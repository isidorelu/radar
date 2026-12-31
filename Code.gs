/**
 * Radar sync script for Google Sheets.
 * Paste this into Extensions → Apps Script in your RADAR sheet.
 * 1. Change KEY below to a private phrase of your own.
 * 2. Deploy → New deployment → Web app → Execute as: Me · Who has access: Anyone.
 * 3. Copy the web app URL into Radar → Settings → Script URL, and the same KEY into Key.
 */
const KEY = 'change-this-to-your-own-private-key';

function doGet(e) {
  if (!e || !e.parameter || e.parameter.key !== KEY) return out_({ ok: false, error: 'Wrong key' });
  return out_({ ok: true, data: read_() });
}

function doPost(e) {
  let body;
  try { body = JSON.parse(e.postData.contents); } catch (err) { return out_({ ok: false, error: 'Bad request' }); }
  if (body.key !== KEY) return out_({ ok: false, error: 'Wrong key' });
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { write_(body.data); } finally { lock.releaseLock(); }
  return out_({ ok: true });
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// Known columns come first; any new field the app adds later gets its own column automatically.
const ITEM_COLS = ['id', 'name', 'when', 'yearly', 'year', 'check', 'link', 'tags', 'note', 'star', 'skipFind', 'resolved', 'updated', 'deleted'];

function sheet_(name) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheetByName(name) || ss.insertSheet(name);
}

function rows_(sh) {
  const v = sh.getDataRange().getValues();
  if (v.length < 2) return [];
  const h = v[0];
  return v.slice(1).filter(r => r.join('') !== '').map(r => { const o = {}; h.forEach((k, i) => { o[k] = r[i]; }); return o; });
}

function read_() {
  const items = rows_(sheet_('Items')).map(r => {
    const o = {};
    Object.keys(r).forEach(k => {
      const v = r[k];
      if (k === 'resolved') o[k] = v ? JSON.parse(v) : {};
      else if (k === 'year') o[k] = v === '' ? null : Number(v);
      else if (k === 'updated') o[k] = Number(v) || 0;
      else if (v === true || v === false) o[k] = v;
      else if (v === 'TRUE' || v === 'FALSE') o[k] = v === 'TRUE';
      else o[k] = String(v);
    });
    return o;
  });
  const weeks = {};
  rows_(sheet_('Weeks')).forEach(r => { const k = String(r.week); const o = {}; Object.keys(r).forEach(c => { if (c !== 'week') o[c] = c === 'updated' ? Number(r[c]) || 0 : String(r[c]); }); weeks[k] = o; });
  const quarters = {};
  rows_(sheet_('Quarters')).forEach(r => { const k = String(r.quarter); const o = {}; Object.keys(r).forEach(c => { if (c !== 'quarter') o[c] = c === 'updated' ? Number(r[c]) || 0 : String(r[c]); }); quarters[k] = o; });
  const meta = sheet_('Settings').getRange('A1').getValue();
  const settings = meta ? JSON.parse(meta) : null;
  if (!items.length && !settings) return null;
  return { v: 1, items: items, weeks: weeks, quarters: quarters, settings: settings };
}

function write_(d) {
  const extra = unique_((d.items || []).map(i => Object.keys(i))).filter(k => ITEM_COLS.indexOf(k) < 0);
  const icols = ITEM_COLS.concat(extra);
  const items = (d.items || []).map(i => icols.map(c => c === 'resolved' ? JSON.stringify(i.resolved || {}) : (i[c] == null ? '' : i[c])));
  put_(sheet_('Items'), icols, items);
  const wk = Object.keys(d.weeks || {}).sort();
  const wcols = ['week'].concat(unique_(wk.map(k => Object.keys(d.weeks[k]))));
  put_(sheet_('Weeks'), wcols, wk.map(k => wcols.map(c => c === 'week' ? k : (d.weeks[k][c] == null ? '' : d.weeks[k][c]))));
  const qk = Object.keys(d.quarters || {}).sort();
  const qcols = ['quarter'].concat(unique_(qk.map(k => Object.keys(d.quarters[k]))));
  put_(sheet_('Quarters'), qcols, qk.map(k => qcols.map(c => c === 'quarter' ? k : (d.quarters[k][c] == null ? '' : d.quarters[k][c]))));
  const st = sheet_('Settings'); st.clear(); st.getRange('A1').setValue(JSON.stringify(d.settings || {}));
}

function unique_(arrs) {
  const s = []; arrs.forEach(a => a.forEach(k => { if (s.indexOf(k) < 0) s.push(k); }));
  return s.sort((a, b) => (a === 'note') - (b === 'note') || (a === 'updated') - (b === 'updated'));
}

function put_(sh, cols, data) {
  sh.clear();
  sh.getRange(1, 1, 1, cols.length).setValues([cols]).setFontWeight('bold');
  if (data.length) sh.getRange(2, 1, data.length, cols.length).setNumberFormat('@').setValues(data.map(r => r.map(v => typeof v === 'boolean' ? String(v).toUpperCase() : String(v))));
  sh.setFrozenRows(1);
}
