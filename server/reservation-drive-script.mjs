export function reservationDriveScript({origin,folder,key,calendar=true}){
 return `// Myeong Ga reservation confirmations. Keep this script private.
const ARCHIVE_URL = ${JSON.stringify(origin+'/api/integrations/reservation-drive')};
const ARCHIVE_FOLDER = ${JSON.stringify(folder)};
const ARCHIVE_KEY = ${JSON.stringify(key)};
${calendar?`const CALENDAR_URL = ${JSON.stringify(origin+'/api/integrations/reservation-calendar')};
const ADMIN_LINK = ${JSON.stringify(origin+'/admin?')};
const CALENDAR_NAME = '명가 예약';
const CALENDAR_MARKER = 'Myeong Ga · reservation calendar · ' + ADMIN_LINK;
const CALENDAR_TAG = 'myeonggaReservation';`:''}

function setupReservationArchive() {
  if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'syncReservationArchive')) {
    ScriptApp.newTrigger('syncReservationArchive').timeBased().everyMinutes(5).create();
  }
  syncReservationArchive();
}

function requestArchive_(suffix, payload) {
  return requestSync_(ARCHIVE_URL + suffix, payload);
}

function requestSync_(url, payload) {
  const options = {
    headers: {Authorization: 'Bearer ' + ARCHIVE_KEY},
    muteHttpExceptions: true,
    followRedirects: false
  };
  if (payload) {
    options.method = 'post';
    options.contentType = 'application/json';
    options.payload = JSON.stringify(payload);
  }
  const response = UrlFetchApp.fetch(url, options);
  const status = response.getResponseCode();
  if (status !== 200) {
    const error = new Error('Myeong Ga sync HTTP ' + status);
    error.status = status;
    throw error;
  }
  return response;
}

function archiveFolder_(parent, name) {
  const folders = parent.getFoldersByName(name);
  return folders.hasNext() ? folders.next() : parent.createFolder(name);
}

function syncReservationArchive() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(3000)) return;
  try {
    const failures = [];
    try { syncDrivePDFs_(); } catch (error) { failures.push('Drive PDF sync failed.'); }
    ${calendar?"try { syncGoogleCalendar_(); } catch (error) { failures.push('Google Calendar sync failed.'); }":''}
    if (failures.length) throw new Error(failures.join(' '));
  } finally {
    lock.releaseLock();
  }
}
function syncDrivePDFs_() {
  const root = DriveApp.getFolderById(ARCHIVE_FOLDER);
  const items = JSON.parse(requestArchive_('').getContentText()).items;
  let failures = 0;
  for (const item of items) {
    try {
      const month = archiveFolder_(archiveFolder_(root, item.date.slice(0,4)), item.date.slice(5,7));
      const existing = month.getFilesByName(item.filename);
      let file;
      if (existing.hasNext()) {
        file = existing.next();
      } else {
        const response = requestArchive_('?id=' + encodeURIComponent(item.id));
        const pdf = response.getBlob();
        if (pdf.getContentType() !== 'application/pdf') throw new Error('Confirmation is not a PDF');
        file = month.createFile(pdf.setName(item.filename));
      }
      requestArchive_('', {id:item.id,fileId:file.getId()});
    } catch (error) {
      if (error.status !== 404 && error.status !== 409) failures++;
    }
  }
  if (failures) throw new Error(failures + ' reservation PDF uploads remain pending and will retry.');
}
`+(calendar?`
function ownedReservationCalendar_(properties) {
  const primary = CalendarApp.getDefaultCalendar().getId();
  const saved = properties.getProperty('myeonggaCalendarId');
  if (saved && saved !== primary) {
    const calendar = CalendarApp.getCalendarById(saved);
    if (calendar) {
      if (calendar.isOwnedByMe() && (calendar.getDescription() === CALENDAR_MARKER || calendar.getName() === CALENDAR_NAME)) return calendar;
      throw new Error('The saved reservation calendar could not be verified.');
    }
  }
  const calendars = CalendarApp.getOwnedCalendarsByName(CALENDAR_NAME);
  const calendar = calendars.find(c => c.getId() !== primary && c.getDescription() === CALENDAR_MARKER) ||
    CalendarApp.createCalendar(CALENDAR_NAME, {description:CALENDAR_MARKER,timeZone:'Asia/Bangkok'});
  if (calendar.getId() === primary) throw new Error('The primary calendar cannot be used for reservations.');
  properties.setProperty('myeonggaCalendarId',calendar.getId());
  return calendar;
}

function readCalendarSource_(properties) {
  const events = new Map();
  let from = properties.getProperty('myeonggaCalendarFrom') || '';
  let after = '';
  do {
    const params = '?from=' + encodeURIComponent(from) + '&after=' + encodeURIComponent(after);
    const page = JSON.parse(requestSync_(CALENDAR_URL + params).getContentText());
    if (!Array.isArray(page.events) || !page.from || page.timezone !== 'Asia/Bangkok') throw new Error('Invalid reservation calendar source.');
    from = page.from;
    for (const event of page.events) events.set(event.id,event);
    if (page.next && after && page.next <= after) throw new Error('Invalid reservation calendar cursor.');
    after = page.next;
  } while (after);
  return {from,events};
}

function managedReservationId_(event) {
  const tagged = event.getTag(CALENDAR_TAG);
  if (tagged) return tagged;
  // The link is written with the event so an interrupted tag write cannot create a duplicate.
  const lines = String(event.getDescription()||'').trim().split('\\n');
  const link = lines[lines.length-1];
  if (!link.startsWith(ADMIN_LINK)) return null;
  const query = link.slice(ADMIN_LINK.length);
  if (!query.startsWith('section=bookings&date=')) return null;
  const id = query.split('&').find(part => part.startsWith('reservation='));
  const value = id && id.slice('reservation='.length);
  return value && /^[0-9a-f-]{20,60}$/i.test(value)?value:null;
}

function reconcileGoogleCalendar_(calendar,source,properties) {
  const {from,events} = source;
  const fromDate = new Date(from + 'T00:00:00+07:00');
  let cutoff = Math.max(Date.now() + 367*86400000,Number(properties.getProperty('myeonggaCalendarThrough') || 0));
  for (const event of events.values()) cutoff = Math.max(cutoff,Date.parse(event.end) + 60000);
  properties.setProperty('myeonggaCalendarThrough',String(cutoff));
  const current = new Map(),duplicates = [];
  for (const event of calendar.getEvents(fromDate,new Date(cutoff))) {
    const id = managedReservationId_(event);
    if (!id) continue;
    if (current.has(id)) duplicates.push(event);
    else current.set(id,event);
  }
  for (const item of events.values()) {
    const start = new Date(item.start),end = new Date(item.end);
    const color = CalendarApp.EventColor[item.color];
    let event = current.get(item.id);
    if (!event) {
      event = calendar.createEvent(item.title,start,end,{description:item.description});
    } else {
      if (event.getTitle() !== item.title) event.setTitle(item.title);
      if (event.getStartTime().getTime() !== start.getTime() || event.getEndTime().getTime() !== end.getTime()) event.setTime(start,end);
      if (event.getDescription() !== item.description) event.setDescription(item.description);
    }
    if (String(event.getColor()) !== String(color)) event.setColor(color);
    if (event.getTag(CALENDAR_TAG) !== item.id) event.setTag(CALENDAR_TAG,item.id);
  }
  for (const [id,event] of current) if (!events.has(id)) event.deleteEvent();
  for (const event of duplicates) event.deleteEvent();
}

function syncGoogleCalendar_() {
  const properties = PropertiesService.getScriptProperties();
  let stage = 'source';
  try {
    const source = readCalendarSource_(properties);
    stage = 'calendar';
    const calendar = ownedReservationCalendar_(properties);
    properties.setProperty('myeonggaCalendarFrom',source.from);
    stage = 'write';
    reconcileGoogleCalendar_(calendar,source,properties);
  } catch (error) {
    requestSync_(CALENDAR_URL,{error:stage});
    throw error;
  }
  requestSync_(CALENDAR_URL,{});
}

`:'');
}
