/**
 * Indian Auto Wheels Career CV + website leads integration.
 * Deploy as Web app: Execute as Me; Who has access: Anyone.
 * CV uploads are limited to 5 MB in the website and saved privately in Google Drive.
 */
const SPREADSHEET_ID = '1e-N6stPwW_x4P00ICZbJG6f6lAObiSAgDG3-G7ekW3g';
const SHEET_NAME = 'Website Leads';
const CV_FOLDER_NAME = 'IAW Career CVs';
const HEADERS = [
  'Submitted At', 'Form Type', 'Name', 'Phone', 'Email', 'Position',
  'Location', 'Experience', 'Product', 'Requirement', 'CV Filename',
  'CV Drive Link', 'Page URL'
];

function getLeadsSheet_() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
    sheet.autoResizeColumns(1, HEADERS.length);
  } else {
    // Add the CV Drive Link column to an existing version of the sheet if needed.
    const existingHeaders = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getDisplayValues()[0];
    if (existingHeaders.indexOf('CV Drive Link') === -1) {
      const cvNameIndex = existingHeaders.indexOf('CV Filename');
      const insertAt = cvNameIndex >= 0 ? cvNameIndex + 2 : sheet.getLastColumn() + 1;
      sheet.insertColumnBefore(insertAt);
      sheet.getRange(1, insertAt).setValue('CV Drive Link').setFontWeight('bold');
    }
  }
  return sheet;
}

function getCvFolder_() {
  const folders = DriveApp.getFoldersByName(CV_FOLDER_NAME);
  return folders.hasNext() ? folders.next() : DriveApp.createFolder(CV_FOLDER_NAME);
}

function saveCvToDrive_(data) {
  if (!data.cv_base64 || !data.cv_filename) return '';
  const bytes = Utilities.base64Decode(data.cv_base64);
  if (bytes.length > 5 * 1024 * 1024) throw new Error('CV file exceeds the 5 MB limit.');
  const safeName = String(data.cv_filename).replace(/[\\/:*?"<>|#%{}~&]/g, '_').slice(0, 150);
  const mimeType = data.cv_mime_type || 'application/octet-stream';
  const blob = Utilities.newBlob(bytes, mimeType, safeName);
  const file = getCvFolder_().createFile(blob);
  // Keep file private; HR must be signed into a Google account with Drive access.
  return file.getUrl();
}


/** Send every website form to the correct team. Career applications go only to HR. */
function sendLeadEmail_(data, rowData, cvUrl) {
  const isCareer = String(data.form_type || '').trim().toLowerCase() === 'career application';
  const recipient = isCareer ? 'hr@indianautowheels.com' : 'businesshead@indianautowheels.com';
  const subject = (isCareer ? 'New Career Application' : 'New Website Enquiry') + ' - ' + (data.name || 'Website Visitor');
  const fields = [
    ['Submitted At', rowData['Submitted At']], ['Form Type', data.form_type || ''],
    ['Name', data.name || ''], ['Phone', data.phone || ''], ['Email', data.email || ''],
    ['Position', data.position || ''], ['Location', data.location || ''],
    ['Experience', data.experience || ''], ['Product', data.product || ''],
    ['Requirement', data.message || data.requirement || ''],
    ['CV Filename', data.cv_filename || ''], ['CV Drive Link', cvUrl || 'Not provided'],
    ['Page URL', data.page_url || '']
  ];
  const plainBody = 'A new form has been submitted on Indian Auto Wheels website.\n\n' +
    fields.map(function (item) { return item[0] + ': ' + (item[1] || 'Not provided'); }).join('\n');
  const htmlBody = '<p>A new form has been submitted on <b>Indian Auto Wheels</b> website.</p><table border="1" cellpadding="6" cellspacing="0">' +
    fields.map(function (item) {
      const value = String(item[1] || 'Not provided');
      const safe = value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const cell = item[0] === 'CV Drive Link' && cvUrl ? '<a href="' + cvUrl + '">Open uploaded CV</a>' : safe;
      return '<tr><th align="left">' + item[0] + '</th><td>' + cell + '</td></tr>';
    }).join('') + '</table>';
  try {
    MailApp.sendEmail({ to: recipient, subject: subject, body: plainBody, htmlBody: htmlBody, name: 'Indian Auto Wheels Website' });
    return true;
  } catch (mailError) {
    console.error('Lead email failed for ' + recipient + ': ' + mailError);
    return false;
  }
}

function doGet() {
  try {
    const sheet = getLeadsSheet_();
    return ContentService.createTextOutput(JSON.stringify({
      ok: true,
      service: 'Indian Auto Wheels Website Leads',
      sheet: SHEET_NAME,
      rows: Math.max(0, sheet.getLastRow() - 1),
      cvFolder: CV_FOLDER_NAME
    })).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ok:false, error:String(err)}))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    const data = JSON.parse(raw);
    let cvUrl = '';
    if (data.form_type === 'Career Application' && data.cv_base64) {
      cvUrl = saveCvToDrive_(data);
    }
    
const rowData = {
  'Submitted At': Utilities.formatDate(
    data.submitted_at ? new Date(data.submitted_at) : new Date(),
    'Asia/Kolkata',
    "dd MMM yyyy 'at' h:mm a"
  ),
  'Form Type': data.form_type || '',
  'Name': data.name || '',
  'Phone': data.phone || '',
  'Email': data.email || '',
  'Position': data.position || '',
  'Location': data.location || '',
  'Experience': data.experience || '',
  'Product': data.product || '',
  'Requirement': data.message || data.requirement || '',
  'CV Filename': data.cv_filename || '',
  'CV Drive Link': cvUrl,
  'Page URL': data.page_url || ''
};

    lock.waitLock(20000);
    try {
      const sheet = getLeadsSheet_();
      const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getDisplayValues()[0];
      sheet.appendRow(headers.map(h => rowData[h] === undefined ? '' : rowData[h]));
      SpreadsheetApp.flush();
    } finally {
      lock.releaseLock();
    }
    const emailSent = sendLeadEmail_(data, rowData, cvUrl);
    return ContentService.createTextOutput(JSON.stringify({ok:true, saved:true, cv_url:cvUrl, email_sent:emailSent}))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    console.error(err && err.stack ? err.stack : err);
    return ContentService.createTextOutput(JSON.stringify({ok:false, saved:false, error:String(err)}))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function testSheetWrite() {
  const sheet = getLeadsSheet_();
  const test = {
    'Submitted At': new Date().toISOString(), 'Form Type': 'SETUP TEST',
    'Name': 'Test Row', 'Requirement': 'Test entry - safe to delete',
    'Page URL': 'Apps Script testSheetWrite'
  };
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getDisplayValues()[0];
  sheet.appendRow(headers.map(h => test[h] || ''));
  SpreadsheetApp.flush();
  Logger.log('Test row added.');
}
