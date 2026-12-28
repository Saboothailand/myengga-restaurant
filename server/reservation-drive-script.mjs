export function reservationDriveScript({origin,folder,key}){
 return `// Myeong Ga reservation confirmations. Keep this script private.
const ARCHIVE_URL = ${JSON.stringify(origin+'/api/integrations/reservation-drive')};
const ARCHIVE_FOLDER = ${JSON.stringify(folder)};
const ARCHIVE_KEY = ${JSON.stringify(key)};

function setupReservationArchive() {
  DriveApp.getFolderById(ARCHIVE_FOLDER).getName();
  requestArchive_('');
  if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'syncReservationArchive')) {
    ScriptApp.newTrigger('syncReservationArchive').timeBased().everyMinutes(5).create();
  }
  syncReservationArchive();
}

function requestArchive_(suffix, payload) {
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
  const response = UrlFetchApp.fetch(ARCHIVE_URL + suffix, options);
  const status = response.getResponseCode();
  if (status !== 200) {
    const error = new Error('Reservation archive HTTP ' + status);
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
  } finally {
    lock.releaseLock();
  }
}
`;
}
