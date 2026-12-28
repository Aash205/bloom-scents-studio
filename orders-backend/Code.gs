/**
 * SparkUpp order tracker. Lives inside a Google Sheet.
 * Setup steps are in SETUP.md. Run setup() once before deploying.
 */
const SHEET = "Orders";
const STAGES = ["Received", "Confirmed", "Being made", "Sent", "Delivered", "Cancelled"];
const HEAD = ["Order", "Date", "Status", "Name", "Phone", "Area", "Items", "Total (site)", "Via", "Customer note", "Updated", "Private notes"];

function setup() {
  const book = SpreadsheetApp.getActive();
  const s = book.getSheetByName(SHEET) || book.insertSheet(SHEET, 0);
  s.getRange(1, 1, 1, HEAD.length).setValues([HEAD]).setFontWeight("bold").setBackground("#43312c").setFontColor("#ffffff");
  s.setFrozenRows(1);
  s.getRange("C2:C").setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(STAGES, true).build());
  s.getRange("D2:G").setNumberFormat("@");
  s.setColumnWidth(7, 380);
}

/** Stamps the Updated column whenever you change a status. */
function onEdit(e) {
  const r = e.range;
  if (r.getSheet().getName() === SHEET && r.getColumn() === 3 && r.getRow() > 1) r.getSheet().getRange(r.getRow(), 11).setValue(new Date());
}

/** Trims text and stops it from being run as a spreadsheet formula. */
function clean(v, max) {
  const t = String(v == null ? "" : v).trim().slice(0, max);
  return /^[=+\-@\t\r]/.test(t) ? "'" + t : t;
}
const json = (o) => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);

function rowOf(s, id) {
  const hit = s.getRange("A:A").createTextFinder(id).matchEntireCell(true).matchCase(true).findNext();
  return hit ? hit.getRow() : 0;
}

function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (_) { return json({ ok: false }); }
  if (!d || !/^SU-[A-Z2-9]{6}$/.test(d.id) || !d.name || !d.phone || !d.items) return json({ ok: false });
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const s = SpreadsheetApp.getActive().getSheetByName(SHEET);
    if (rowOf(s, d.id)) return json({ ok: true });
    const now = new Date();
    s.appendRow([d.id, now, "Received", clean(d.name, 80), clean(d.phone, 20), clean(d.area, 160), clean(d.items, 6000), Number(d.total) || 0, clean(d.via, 12), clean(d.note, 400), now, ""]);
  } finally {
    lock.releaseLock();
  }
  return json({ ok: true });
}

/** Customers need the order number AND the last 4 digits of their phone. Never returns name, phone or address. */
function doGet(e) {
  const id = String(e.parameter.id || "").toUpperCase();
  const last4 = String(e.parameter.last4 || "");
  if (!/^SU-[A-Z2-9]{6}$/.test(id) || !/^\d{4}$/.test(last4)) return json({ found: false });
  const s = SpreadsheetApp.getActive().getSheetByName(SHEET);
  const row = rowOf(s, id);
  if (!row) return json({ found: false });
  const v = s.getRange(row, 1, 1, HEAD.length).getValues()[0];
  if (String(v[4]).replace(/\D/g, "").slice(-4) !== last4) return json({ found: false });
  return json({ found: true, order: { id: v[0], status: v[2], items: v[6], total: v[7], updated: new Date(v[10]).toISOString() } });
}
