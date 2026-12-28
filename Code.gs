/**
 * ديار — استقبال طلبات النموذج التجريبي في Google Sheets
 * الصق هذا الملف في: الجدول ← Extensions ← Apps Script
 * ثم شغّل setupSheet مرة واحدة، وبعدها انشره كـ Web App.
 */
const SHEET_NAME = 'الطلبات';
const TIME_ZONE = 'Europe/Istanbul';

// [عنوان العمود، اسم الحقل القادم من الصفحة، عرض العمود]
const COLUMNS = [
  ['رقم الطلب', 'orderId', 150],
  ['التاريخ', null, 140],
  ['الحالة', null, 80],
  ['المصدر', 'source', 120],
  ['العبارة', 'phrase', 260],
  ['الشكل', 'shape', 70],
  ['المقاس', 'size', 130],
  ['نقشة السجاد', 'theme', 150],
  ['الإطار', 'frame', 130],
  ['نوع الطلب', 'orderType', 90],
  ['الكمية', 'quantity', 70],
  ['سعر القطعة (₺)', 'unitPrice', 110],
  ['الخصم (₺)', 'discount', 90],
  ['الإجمالي التقديري (₺)', 'total', 150],
  ['الاسم', 'name', 140],
  ['الجوال', 'phone', 150],
  ['المدينة', 'city', 110],
  ['ملاحظات', 'notes', 220],
  ['الدفع', null, 150]
];
const NUMERIC = ['quantity', 'unitPrice', 'discount', 'total'];
const REQUIRED = ['orderId', 'phrase', 'name', 'phone', 'city'];

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const order = JSON.parse(e.postData.contents);
    const missing = REQUIRED.filter(function (k) { return !String(order[k] || '').trim(); });
    if (missing.length) return reply({ ok: false, error: 'Missing: ' + missing.join(', ') });
    return reply({ ok: true, duplicate: !addOrder(order), orderId: order.orderId });
  } catch (err) {
    return reply({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

// افتح رابط الـ Web App في المتصفح للتأكد من أنه يعمل
function doGet() {
  return reply({ ok: true, service: 'Diyar demo orders' });
}

/** يضيف الطلب كصف واحد. يعيد false إذا كان رقم الطلب موجودًا من قبل. */
function addOrder(order) {
  const sheet = getSheet();
  const last = sheet.getLastRow();
  if (last > 1) {
    const ids = sheet.getRange(2, 1, last - 1, 1).getValues();
    if (ids.some(function (r) { return String(r[0]) === String(order.orderId); })) return false;
  }
  const row = COLUMNS.map(function (c) {
    if (c[0] === 'التاريخ') return Utilities.formatDate(new Date(), TIME_ZONE, 'yyyy-MM-dd HH:mm');
    if (c[0] === 'الحالة') return 'جديد';
    if (c[0] === 'الدفع') return 'تجريبي، بلا دفع';
    if (NUMERIC.indexOf(c[1]) !== -1) return Number(order[c[1]]) || 0;
    return asText(order[c[1]]);
  });
  sheet.getRange(last + 1, 1, 1, row.length).setValues([row])
    .setVerticalAlignment('middle').setHorizontalAlignment('right').setWrap(true);
  SpreadsheetApp.flush();
  return true;
}

/** يمنع تنفيذ أي نص يكتبه العميل كمعادلة، مثل =... أو +90 */
function asText(value) {
  const s = String(value == null ? '' : value).slice(0, 500);
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
}

function getSheet() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  return book.getSheetByName(SHEET_NAME) || createSheet(book);
}

function createSheet(book) {
  const sheet = book.insertSheet(SHEET_NAME, 0);
  sheet.setRightToLeft(true);
  sheet.getRange(1, 1, 1, COLUMNS.length)
    .setValues([COLUMNS.map(function (c) { return c[0]; })])
    .setBackground('#6B1D2B').setFontColor('#FFF6EA').setFontWeight('bold')
    .setHorizontalAlignment('right').setVerticalAlignment('middle');
  sheet.setRowHeight(1, 36);
  sheet.setFrozenRows(1);
  COLUMNS.forEach(function (c, i) {
    sheet.setColumnWidth(i + 1, c[2]);
    if (['unitPrice', 'discount', 'total'].indexOf(c[1]) !== -1) {
      sheet.getRange(2, i + 1, sheet.getMaxRows() - 1, 1).setNumberFormat('#,##0');
    }
  });
  return sheet;
}

/** شغّلها مرة واحدة: تنشئ الورقة وتطلب الصلاحية */
function setupSheet() {
  getSheet();
}

/** اختياري: يضيف طلبًا وهميًا للتأكد من شكل الجدول */
function addTestOrder() {
  addOrder({
    orderId: 'TEST-' + Date.now(), source: 'حسب الطلب', phrase: 'ربّ اشرح لي صدري', shape: 'أفقي',
    size: 'وسط (60×30 سم)', theme: 'كحلي مزخرف', frame: 'ذهبي معتّق', orderType: 'تجزئة', quantity: 1,
    unitPrice: 2700, discount: 0, total: 2700, name: 'عميل تجريبي', phone: '+90 500 000 00 00',
    city: 'إسطنبول', notes: 'طلب وهمي للعرض'
  });
}

function reply(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}
