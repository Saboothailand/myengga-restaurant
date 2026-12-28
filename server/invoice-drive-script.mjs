export function invoiceDriveScript({origin,folder,key}){
 return `// 명가 부가세 영수증 자동 저장. 이 설치 코드는 비공개로 보관하세요.
const INVOICE_ARCHIVE_API = ${JSON.stringify(origin+'/api/integrations/invoice-drive')};
const INVOICE_ARCHIVE_FOLDER = ${JSON.stringify(folder)};
const INVOICE_ARCHIVE_KEY = ${JSON.stringify(key)};

function setupInvoiceArchive() {
  syncInvoiceArchive();
  if (!ScriptApp.getProjectTriggers().some(trigger => trigger.getHandlerFunction() === 'syncInvoiceArchive')) {
    ScriptApp.newTrigger('syncInvoiceArchive').timeBased().everyMinutes(5).create();
  }
}

function invoiceRequest_(suffix, payload) {
  const options = {
    headers: {Authorization: 'Bearer ' + INVOICE_ARCHIVE_KEY},
    followRedirects: false,
    muteHttpExceptions: true
  };
  if (payload) {
    options.method = 'post';
    options.contentType = 'application/json';
    options.payload = JSON.stringify(payload);
  }
  const response = UrlFetchApp.fetch(INVOICE_ARCHIVE_API + suffix, options);
  if (response.getResponseCode() !== 200) throw new Error('Invoice archive HTTP ' + response.getResponseCode());
  return response;
}

function invoiceFolder_(parent, name) {
  const matches = parent.getFoldersByName(name);
  return matches.hasNext() ? matches.next() : parent.createFolder(name);
}

function syncInvoiceArchive() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(3000)) return;
  try {
    let root;
    try {
      root = DriveApp.getFolderById(INVOICE_ARCHIVE_FOLDER);
      root.getName();
    } catch (error) {
      invoiceRequest_('', {state:'folder'});
      throw new Error('부가세영수증 폴더를 열 수 없습니다.');
    }
    const {items} = JSON.parse(invoiceRequest_('').getContentText());
    let failed = false;
    for (const item of items) {
      let stage = 'drive';
      try {
        const month = invoiceFolder_(invoiceFolder_(root, item.day.slice(0, 4)), item.day.slice(5, 7));
        const matching = month.getFilesByName(item.filename);
        let file;
        if (matching.hasNext()) file = matching.next();
        else {
          stage = 'pdf';
          const pdf = invoiceRequest_('?id=' + encodeURIComponent(item.id)).getBlob();
          if (pdf.getContentType() !== 'application/pdf') throw new Error('Invalid invoice PDF');
          stage = 'drive';
          file = month.createFile(pdf.setName(item.filename));
        }
        invoiceRequest_('', {id:item.id,fileId:file.getId()});
      } catch (error) {
        failed = true;
        try { invoiceRequest_('', {id:item.id,error:stage}); } catch (_) {}
      }
    }
    invoiceRequest_('', {state:failed?'pending':'ok'});
  } finally {
    lock.releaseLock();
  }
}
`;
}
