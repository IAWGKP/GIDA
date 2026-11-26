/**
 * Indian Auto Wheels website forms -> Google Sheets
 * IMPORTANT: Replace SPREADSHEET_ID with the ID from your Google Sheet URL.
 * Sheet URL example: https://docs.google.com/spreadsheets/d/THIS_IS_THE_ID/edit
 * Deploy as Web app: Execute as Me; Who has access: Anyone.
 */
const SPREADSHEET_ID = 'PASTE_YOUR_GOOGLE_SPREADSHEET_ID_HERE';
const SHEET_NAME = 'Website Leads';
const HEADERS = [
  'Submitted At', 'Form Type', 'Name', 'Phone', 'Email', 'Position',
  'Location', 'Experience', 'Product', 'Requirement', 'CV Filename', 'Page URL'
];

function getLeadsSheet_() {
  if (!SPREADSHEET_ID || SPREADSHEET_ID.includes('PASTE_YOUR_')) {
    throw new Error('Set SPREADSHEET_ID in Apps Script before deploying.');
  }
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
    sheet.autoResizeColumns(1, HEADERS.length);
  }
  return sheet;
}


function sendLeadEmail_(data) {
  const isCareer = String(data.form_type || '').trim().toLowerCase() === 'career application';
  const recipient = isCareer ? 'hr@indianautowheels.com' : 'businesshead@indianautowheels.com';
  const fields = [
    ['Submitted At', data.submitted_at || new Date().toISOString()], ['Form Type', data.form_type || ''],
    ['Name', data.name || ''], ['Phone', data.phone || ''], ['Email', data.email || ''],
    ['Position', data.position || ''], ['Location', data.location || ''],
    ['Experience', data.experience || ''], ['Product', data.product || ''],
    ['Requirement', data.message || data.requirement || ''], ['CV Filename', data.cv_filename || ''],
    ['Page URL', data.page_url || '']
  ];
  const body = 'A new form has been submitted on Indian Auto Wheels website.\n\n' +
    fields.map(function (item) { return item[0] + ': ' + (item[1] || 'Not provided'); }).join('\n');
  try {
    MailApp.sendEmail(recipient, (isCareer ? 'New Career Application' : 'New Website Enquiry') + ' - ' + (data.name || 'Website Visitor'), body);
    return true;
  } catch (err) {
    console.error('Lead email failed for ' + recipient + ': ' + err);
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
      message: 'Web app is reachable. Submit a test form to verify writing.'
    })).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ok:false, error:String(err)}))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doPost(e) {
  try {
    const raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    const data = JSON.parse(raw);
    const row = [
      data.submitted_at || new Date().toISOString(),
      data.form_type || '', data.name || '', data.phone || '', data.email || '',
      data.position || '', data.location || '', data.experience || '',
      data.product || '', data.message || data.requirement || '',
      data.cv_filename || '', data.page_url || ''
    ];
    const lock = LockService.getScriptLock();
    lock.waitLock(15000);
    try {
      const sheet = getLeadsSheet_();
      sheet.appendRow(row);
      SpreadsheetApp.flush();
    } finally {
      lock.releaseLock();
    }
    const emailSent = sendLeadEmail_(data);
    return ContentService.createTextOutput(JSON.stringify({ok:true, saved:true, email_sent:emailSent}))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    console.error(err && err.stack ? err.stack : err);
    return ContentService.createTextOutput(JSON.stringify({ok:false, saved:false, error:String(err)}))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

// Run this once from the Apps Script editor to verify permissions and sheet writing.
function testSheetWrite() {
  const sheet = getLeadsSheet_();
  sheet.appendRow([new Date().toISOString(), 'SETUP TEST', 'Test Row', '', '', '', '', '', '', 'Delete this test row after checking.', '', 'Apps Script testSheetWrite']);
  SpreadsheetApp.flush();
  Logger.log('Test row added. Check the Website Leads tab in your spreadsheet.');
}
