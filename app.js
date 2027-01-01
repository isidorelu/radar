/* Radar app */
(function () {
'use strict';
const C = window.RadarCore;
const LS = 'radar.v1', LSUI = 'radar.ui.v1';
const $ = (s, el) => (el || document).querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const now = () => Date.now();
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const P = {
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
  week: '<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4M7 14h10"/>',
  year: '<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4M8 14h1M12 14h1M16 14h1M8 17h1M12 17h1"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  cl: '<path d="M15 5l-7 7 7 7"/>', cr: '<path d="M9 5l7 7-7 7"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h0a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v0a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
  spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.3M12 17h.01"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  more: '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>',
  sync: '<path d="M20 11a8 8 0 0 0-14.3-4.3L4 8M4 13a8 8 0 0 0 14.3 4.3L20 16M4 4v4h4M20 20v-4h-4"/>',
  radar: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><path d="M12 12l5.5-5.5"/>'
};
const ic = (n, cls) => '<svg class="i' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + P[n] + '</svg>';

/* ---------- state ---------- */
const DEFAULT_SETTINGS = () => ({
  quarters: 'iso13',
  weekFields: [
    { name: 'Mode', options: ['Lock', 'Cruise', 'Unclench', 'Sprint', 'Recovery', 'Short Re-entry', 'Full Re-entry: Acclimate', 'Full Re-entry: Ramp'] },
    { name: 'Where', options: [] }
  ],
  quarterFields: [{ name: 'Role' }, { name: 'Modes' }],
  weekCols: [
    { key: 'week', label: 'Week', on: true }, { key: 'iso', label: 'ISO', on: true }, { key: 'dates', label: 'Dates', on: true },
    { key: 'f:Mode', label: 'Mode', on: true }, { key: 'f:Where', label: 'Where', on: true }, { key: 'notes', label: 'Notes', on: true }
  ],
  quarterCols: [
    { key: 'quarter', label: 'Quarter', on: true }, { key: 'dates', label: 'Dates', on: true }, { key: 'f:Role', label: 'Role', on: true },
    { key: 'f:Modes', label: 'Modes', on: true }, { key: 'notes', label: 'Notes', on: true }, { key: 'page', label: 'Page', on: true }
  ],
  pagePattern: '[[{year}-Q{q}]]', sep: ' • ', boldWeek: true,
  markers: { on: true, current: '🟢', past: '🟡' },
  sync: { url: '', key: '' }, updated: 0
});

function seed() {
  // Starts empty on purpose: this file is public on GitHub. Your data lives on your devices and in your Sheet.
  return { v: 1, items: [], weeks: {}, quarters: {}, settings: DEFAULT_SETTINGS(), touched: false };
}

function load() {
  try { const s = JSON.parse(localStorage.getItem(LS)); if (s && s.items) return normalize(s); } catch (e) {}
  return null;
}
function normalize(s) {
  const d = DEFAULT_SETTINGS();
  s.settings = Object.assign(d, s.settings || {});
  s.settings.markers = Object.assign(DEFAULT_SETTINGS().markers, s.settings.markers || {});
  delete s.settings.sepWeek; delete s.settings.sepQuarter; delete s.settings.qDates;
  s.settings.sync = Object.assign({ url: '', key: '' }, s.settings.sync || {});
  s.weeks = s.weeks || {}; s.quarters = s.quarters || {};
  s.items.forEach(i => { i.resolved = i.resolved || {}; i.skipFind = !!i.skipFind; i.star = !!i.star; i.yearly = !!i.yearly; });
  return s;
}
let state = load() || seed();
const curQ = C.quarterOf(C.today(), state.settings.quarters);
let ui = Object.assign({ view: 'quarter', year: curQ.year, q: curQ.q, filter: 'all', tag: '', search: '' }, (() => { try { return JSON.parse(localStorage.getItem(LSUI)) || {}; } catch (e) { return {}; } })());
ui.search = '';
let syncInfo = { status: state.settings.sync.url ? 'idle' : 'off', at: 0, msg: '' };

function save(silent) {
  try { localStorage.setItem(LS, JSON.stringify(state)); } catch (e) { toast('Could not save on this device'); }
  if (!silent) scheduleSync();
}
function saveUI() { try { localStorage.setItem(LSUI, JSON.stringify({ view: ui.view, year: ui.year, q: ui.q, filter: ui.filter, tag: ui.tag, mapItems: ui.mapItems })); } catch (e) {} }
/* which items the Maps show: 'all', 'none', or a list of tags */
function mapOpts() {
  const m = ui.mapItems;
  if (!m || m === 'all') return {};
  if (m === 'none') return { filter: () => false };
  return { filter: it => m.some(t => hasTag(it, t)) };
}
function mapChips() {
  const m = ui.mapItems || 'all', tags = tagsAll();
  let h = '<div class="chips" id="mchips" role="group" aria-label="Items shown in the Map"><span class="chiplabel">Items</span>' +
    '<button class="chip" data-mitem="all" aria-pressed="' + (m === 'all') + '">All</button>' +
    '<button class="chip" data-mitem="none" aria-pressed="' + (m === 'none') + '">None</button>' +
    tags.map(t => '<button class="chip" data-mitem="' + esc(t) + '" aria-pressed="' + (Array.isArray(m) && m.includes(t)) + '">' + esc(t) + '</button>').join('') + '</div>';
  if (m === 'none') h += '<div class="filterbar"><span>Showing your notes only, no items</span><button class="nb" data-mitem="all">Show all</button></div>';
  else if (Array.isArray(m)) h += '<div class="filterbar"><span>Showing only <b>' + esc(m.join(', ')) + '</b> items</span><button class="nb" data-mitem="all">Show all</button></div>';
  return h;
}
/* notes in the tool: your note in normal text, items in gray */
function notesHtml(x) {
  const p = C.joinParts(x.noteRaw, x.items || [], state.settings.sep);
  return esc(p.note) + esc(p.glue) + (p.items.length ? '<span class="itm">' + esc(p.items.join(p.sep)) + '</span>' : '');
}
const items = () => state.items.filter(i => !i.deleted);

/* ---------- helpers ---------- */
const mode = () => state.settings.quarters;
function dueChecks() {
  const t = C.today(), to = C.add(t, 550);
  const out = [];
  C.allOccurrences(items(), t, to, mode()).forEach(o => {
    const d = C.checkDate(o.item, o);
    if (d && d <= t && !out.find(x => x.item === o.item)) out.push(o);
  });
  return out;
}
function tagsAll() { const s = new Set(); items().forEach(i => String(i.tags || '').split(',').map(x => x.trim()).filter(Boolean).forEach(x => s.add(x))); return [...s].sort(); }
function hasTag(it, t) { return String(it.tags || '').split(',').map(x => x.trim().toLowerCase()).includes(t.toLowerCase()); }
function yearOfContext() { return ui.year; }

/* ---------- render: chrome ---------- */
function renderChrome() {
  const due = dueChecks().length;
  const tabs = [['list', 'List', 'list'], ['quarter', 'Quarter', 'week'], ['year', 'Year', 'year']];
  $('#tabbar').innerHTML = tabs.map(t => '<button class="tab" data-go="' + t[0] + '"' + (ui.view === t[0] ? ' aria-current="page"' : '') + '>' + ic(t[2]) + t[1] + (t[0] === 'list' && due ? '<span class="badge" aria-label="' + due + ' to check">' + due + '</span>' : '') + '</button>').join('');
  const dot = { off: '', idle: '', ok: 'ok', busy: 'busy', err: 'err' }[syncInfo.status];
  const stext = { off: 'Not syncing · on this device', idle: 'Sync ready', ok: 'Synced' + (syncInfo.at ? ' ' + new Date(syncInfo.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : ''), busy: 'Syncing…', err: syncInfo.msg || 'Offline · will retry' }[syncInfo.status];
  $('#side').innerHTML =
    '<div class="brand"><i>' + ic('radar', 's').replace('class="i s"', 'class="i s" style="stroke:#fff"') + '</i>Radar</div>' +
    '<button class="sitem" data-act="new">' + ic('plus', 's') + 'New item<span class="ct">N</span></button>' +
    '<div class="sgap"></div>' +
    tabs.map(t => '<button class="sitem" data-go="' + t[0] + '"' + (ui.view === t[0] ? ' aria-current="page"' : '') + '>' + ic(t[2], 's') + t[1] + (t[0] === 'list' ? '<span class="ct">' + items().length + '</span>' : '') + '</button>').join('') +
    '<button class="sitem" data-act="tocheck">' + ic('search', 's') + 'To check' + (due ? '<span class="ct red">' + due + '</span>' : '<span class="ct">0</span>') + '</button>' +
    '<div class="sgap"></div>' +
    '<button class="sitem" data-act="prompt">' + ic('spark', 's') + 'Find dates</button>' +
    '<button class="sitem" data-act="settings">' + ic('gear', 's') + 'Settings</button>' +
    '<div class="sfoot"><span class="dot ' + dot + '"></span>' + esc(stext) + '</div>';
}

function navBar(left, right) { return '<div class="nav"><div class="l">' + left + '</div><div class="r">' + right + '</div></div>'; }
function phoneMenu() {
  return '<button class="nb phone-only" data-act="menu" aria-label="More">' + ic('more') + '</button>' +
    '<button class="nb phone-only" data-act="new" aria-label="New item">' + ic('plus') + '</button>';
}

/* ---------- render: list ---------- */
function renderList() {
  const f = ui.filter, Y = ui.year;
  const segs = [['all', 'All'], ['approx', 'Approx'], ['check', 'To check'], ['upcoming', 'Upcoming']];
  let h = navBar(
    (f === 'upcoming' || f === 'check') ? '' : '<button class="nb" data-act="py" aria-label="Previous year">' + ic('cl') + '</button><button class="nb" data-act="ny" aria-label="Next year">' + ic('cr') + '</button>' + (Y !== C.today().getUTCFullYear() ? '<button class="nb" data-act="ty">Today</button>' : ''),
    phoneMenu());
  h += '<h1 class="title">' + (f === 'upcoming' ? 'Upcoming' : f === 'check' ? 'To check' : Y) + '</h1>';
  h += '<div class="seg" role="group" aria-label="Filter">' + segs.map(s => '<button data-filter="' + s[0] + '" aria-pressed="' + (f === s[0]) + '">' + s[1] + '</button>').join('') + '</div>';
  h += '<label class="search">' + ic('search', 's') + '<span class="sr">Search</span><input id="q" type="search" placeholder="Search" value="' + esc(ui.search) + '" autocomplete="off"></label>';
  const tags = tagsAll();
  if (tags.length) h += '<div class="chips" id="chips" role="group" aria-label="Tags">' + tags.map(t => '<button class="chip" data-tag="' + esc(t) + '" aria-pressed="' + (ui.tag === t) + '">' + esc(t) + '</button>').join('') + '</div>';
  if (ui.tag) h += '<div class="filterbar"><span>Showing only <b>' + esc(ui.tag) + '</b></span><button class="nb" data-cleartag>Clear</button></div>';
  h += '<div id="listbody">' + listBody() + '</div>';
  return h;
}
function listBody() {
  const f = ui.filter, Y = ui.year, t = C.today();
  let occ;
  if (f === 'check') occ = dueChecks();
  else if (f === 'upcoming') occ = C.allOccurrences(items(), t, C.add(t, 3 * 366), mode()).filter(o => o.end >= t).slice(0, 300);
  else occ = C.allOccurrences(items(), C.D(Y, 0, 1), C.D(Y, 11, 31), mode()).filter(o => o.start.getUTCFullYear() === Y || o.kind === 'week');
  if (f === 'approx') occ = occ.filter(o => o.approx && !o.resolved);
  const q = ui.search.trim().toLowerCase();
  if (q) occ = occ.filter(o => (o.item.name + ' ' + (o.item.tags || '') + ' ' + (o.item.note || '')).toLowerCase().includes(q));
  if (ui.tag) occ = occ.filter(o => hasTag(o.item, ui.tag));
  const undated = (f === 'all' || f === 'approx') ? items().filter(i => { const p = C.parseWhen(i.when, Y, mode()); return (!p || p.error) && (!ui.tag || hasTag(i, ui.tag)) && (!q || (i.name + ' ' + (i.tags || '') + ' ' + (i.note || '')).toLowerCase().includes(q)); }) : [];
  if (!occ.length && !undated.length) {
    const msg = f === 'check' ? 'Nothing to check right now.' : q || ui.tag ? 'No matches.' : 'Nothing here yet. Tap + to add something.';
    return '<div class="empty">' + msg + '</div>';
  }
  const due = new Set(dueChecks().map(o => o.item.id));
  const groups = [];
  occ.forEach(o => {
    const k = f === 'upcoming' || f === 'check' ? C.MONL[o.start.getUTCMonth()] + ' ' + o.start.getUTCFullYear() : C.MONL[o.start.getUTCMonth()];
    let g = groups[groups.length - 1];
    if (!g || g.k !== k) groups.push(g = { k, rows: [] });
    g.rows.push(o);
  });
  let h = '';
  groups.forEach((g, gi) => {
    h += '<div class="cap' + (gi === 0 ? ' first' : '') + '">' + esc(g.k) + '</div><div class="grp">';
    g.rows.forEach(o => {
      const it = o.item, isDue = due.has(it.id);
      const tags = String(it.tags || '').split(',').map(x => x.trim()).filter(Boolean);
      const meta = [it.note, it.yearly ? 'every year' : '', isDue ? 'check now' : (it.check && o.approx && !o.resolved ? 'check in ' + it.check : '')].filter(Boolean).join(' · ');
      h += '<button class="row" data-edit="' + it.id + '" data-y="' + o.start.getUTCFullYear() + '"><div class="main"><div class="nm">' + esc(it.name) + (it.star ? ' <span class="ac" aria-label="In Quarter Map">•</span>' : '') + tags.map(x => '<span class="tagpill">' + esc(x) + '</span>').join('') + '</div>' + (meta ? '<div class="meta' + (isDue ? ' ac' : '') + '">' + esc(meta) + '</div>' : '') + '</div><div class="rt' + (o.approx && !o.resolved ? ' it' : '') + '">' + esc(C.label(o)) + '</div>' + (isDue ? '<span class="chk">' + ic('search', 's') + '</span>' : '') + '</button>';
    });
    h += '</div>';
  });
  if (undated.length) {
    h += '<div class="cap">No date yet</div><div class="grp">' + undated.map(it => '<button class="row" data-edit="' + it.id + '"><div class="main"><div class="nm">' + esc(it.name) + '</div><div class="meta"' + (it.when ? ' style="color:var(--red)"' : '') + '>' + esc(it.when ? 'Can’t read “' + it.when + '” · tap to fix' : 'Add a date when you have one') + '</div></div><span class="chev">' + ic('cr', 's') + '</span></button>').join('') + '</div>';
  }
  return h;
}

/* ---------- render: quarter ---------- */
function renderQuarter() {
  const Y = ui.year, q = ui.q, S = state.settings;
  const wr = C.weekRows(state, Y, q, mapOpts());
  const r = wr.range;
  const qd = state.quarters[Y + '-Q' + q] || {};
  let h = navBar(
    '<button class="nb" data-act="pq" aria-label="Previous quarter">' + ic('cl') + '</button><button class="nb" data-act="nq" aria-label="Next quarter">' + ic('cr') + '</button><button class="nb" data-act="tq">Today</button>',
    '<button class="nb" data-act="copyweek">' + ic('copy', 's') + ' Copy</button>' + phoneMenu());
  h += '<h1 class="title">' + Y + ' · Q' + q + '</h1>';
  const chipsHtml = mapChips();
  h += '<p class="subt">' + C.MONS[r.start.getUTCMonth()] + ' ' + r.start.getUTCDate() + ' – ' + C.MONS[r.end.getUTCMonth()] + ' ' + r.end.getUTCDate() + (r.end.getUTCFullYear() !== r.start.getUTCFullYear() ? ', ' + r.end.getUTCFullYear() : '') + ' · ' + wr.rows.length + ' weeks</p>';
  h += chipsHtml;
  const qf = S.quarterFields.filter(f => qd[f.name]);
  h += '<div class="grp qinfo"><button class="row" data-editq="' + Y + '-Q' + q + '"><div class="main">' +
    (qf.length || qd.note ? qf.map(f => '<div style="display:flex;gap:8px"><span class="k">' + esc(f.name) + '</span><span>' + esc(qd[f.name]) + '</span></div>').join('') + (qd.note ? '<div class="meta" style="margin-top:4px">' + esc(qd.note) + '</div>' : '') : '<span class="sec">Add ' + esc(S.quarterFields.map(f => f.name).join(', ').toLowerCase() || 'notes') + ' for this quarter</span>') +
    '</div><span class="chev">' + ic('cr', 's') + '</span></button></div>';
  const wf = S.weekFields;
  // narrow
  h += '<div class="mapnarrow"><div class="cap">Weeks</div><div class="grp">' + wr.rows.map(x => {
    const vals = wf.map(f => x.data[f.name]).filter(Boolean).join(' · ');
    return '<button class="row wk ' + (x.status === 'current' ? 'cur' : x.status) + '" data-week="' + x.w.key + '"><div class="main"><div><span class="wl">' + x.label + '</span><span class="wd">' + x.dates + '</span></div>' + (vals ? '<div class="meta wr">' + esc(vals) + '</div>' : '') + (x.notes ? '<div class="meta">' + notesHtml(x) + '</div>' : '') + '</div><span class="chev">' + ic('cr', 's') + '</span></button>';
  }).join('') + '</div>' + (wr.extra.length ? '<div class="extra">Also this quarter, date TBC: <span class="it">' + esc(wr.extra.join(' • ')) + '</span></div>' : '') + '</div>';
  // wide
  const cols = S.weekCols.filter(c => c.on);
  h += '<div class="mapwide"><div class="cap">Week Map</div><div class="grp"><table class="map"><thead><tr>' + cols.map(c => '<th scope="col">' + esc(c.label) + '</th>').join('') + '</tr></thead><tbody>' +
    wr.rows.map(x => '<tr class="' + (x.status === 'current' ? 'cur' : x.status) + '" data-week="' + x.w.key + '" tabindex="0">' + cols.map(c => '<td class="' + (c.key === 'week' ? 'b nw' : (c.key === 'iso' || c.key === 'dates') ? 'nw' : '') + '">' + (c.key === 'notes' ? notesHtml(x) : esc(C.cell(c, x, S))) + '</td>').join('') + '</tr>').join('') +
    '</tbody></table></div>' + (wr.extra.length ? '<div class="extra">Also this quarter, date TBC: <span class="it">' + esc(wr.extra.join(' • ')) + '</span></div>' : '') + '</div>';
  h += '<div class="btns"><button class="btn" data-act="copyweek">' + ic('copy', 's') + 'Copy Markdown</button><button class="btn" data-act="copyweektext">Copy as text</button></div>';
  return h;
}

/* ---------- render: year ---------- */
function renderYear() {
  const Y = ui.year, S = state.settings;
  const rows = C.quarterRows(state, Y, mapOpts());
  let h = navBar('<button class="nb" data-act="py" aria-label="Previous year">' + ic('cl') + '</button><button class="nb" data-act="ny" aria-label="Next year">' + ic('cr') + '</button>' + (Y !== C.today().getUTCFullYear() ? '<button class="nb" data-act="ty">Today</button>' : ''),
    '<button class="nb" data-act="copyyear">' + ic('copy', 's') + ' Copy</button>' + phoneMenu());
  h += '<h1 class="title">' + Y + '</h1><p class="subt">Quarter Map · items marked “Show in Quarter Map” appear in Notes</p>' + mapChips();
  h += '<div class="mapnarrow">' + rows.map((x, i) => {
    const vals = S.quarterFields.map(f => x.data[f.name] ? '<div style="display:flex;gap:8px"><span class="sec small" style="width:56px;flex:none">' + esc(f.name) + '</span><span>' + esc(x.data[f.name]) + '</span></div>' : '').join('');
    return '<div class="cap' + (i ? '' : ' first') + '">' + x.label + ' · ' + x.dates + (x.status === 'current' ? ' · now' : '') + '</div><div class="grp"><button class="row wk ' + (x.status === 'current' ? 'cur' : x.status) + '" data-editq="' + x.key + '"><div class="main">' + (vals || '<span class="sec">Add role and modes</span>') + (x.notes ? '<div class="meta" style="margin-top:4px">' + notesHtml(x) + '</div>' : '') + '</div><span class="chev">' + ic('cr', 's') + '</span></button><button class="row tap" data-goq="' + x.q + '"><span class="ac small">Open Week Map</span></button></div>';
  }).join('') + '</div>';
  const cols = S.quarterCols.filter(c => c.on);
  h += '<div class="mapwide"><div class="grp"><table class="map"><thead><tr>' + cols.map(c => '<th scope="col">' + esc(c.label) + '</th>').join('') + '</tr></thead><tbody>' +
    rows.map(x => '<tr class="' + (x.status === 'current' ? 'cur' : x.status) + '" data-editq="' + x.key + '" tabindex="0">' + cols.map(c => '<td class="' + (c.key === 'quarter' ? 'b nw' : (c.key === 'dates' || c.key === 'page') ? 'nw' : '') + '">' + (c.key === 'page' ? '<button class="ac small" data-goq="' + x.q + '">' + esc(x.page || 'Open') + '</button>' : c.key === 'notes' ? notesHtml(x) : esc(C.qcell(c, x))) + '</td>').join('') + '</tr>').join('') +
    '</tbody></table></div></div>';
  h += '<div class="btns"><button class="btn" data-act="copyyear">' + ic('copy', 's') + 'Copy Markdown</button></div>';
  return h;
}

let lastKey = '', navDir = '';
function render() {
  renderChrome();
  const v = $('#view');
  const key = ui.view + ':' + ui.year + ':' + (ui.view === 'quarter' ? ui.q : '') + ':' + (ui.view === 'list' ? ui.filter : '');
  v.innerHTML = ui.view === 'list' ? renderList() : ui.view === 'year' ? renderYear() : renderQuarter();
  if (lastKey && key !== lastKey && !reduced()) {
    v.classList.remove('anim-l', 'anim-r', 'anim-f'); void v.offsetWidth;
    v.classList.add(navDir === 'next' ? 'anim-l' : navDir === 'prev' ? 'anim-r' : 'anim-f');
  }
  lastKey = key; navDir = '';
  if (ui.view === 'list' && ui.tag) requestAnimationFrame(() => keepChipInView(null));
  if (ui.view !== 'list' && Array.isArray(ui.mapItems)) requestAnimationFrame(() => keepChipInView(null, 'mchips'));
  saveUI();
}
function keepChipInView(prevLeft, id) {
  const bar = $('#' + (id || 'chips')); if (!bar) return;
  if (prevLeft != null) bar.scrollLeft = prevLeft;
  const on = bar.querySelector('[aria-pressed=true]'); if (!on) return;
  const l = on.offsetLeft - bar.offsetLeft, r = l + on.offsetWidth;
  if (l < bar.scrollLeft + 8 || r > bar.scrollLeft + bar.clientWidth - 8) bar.scrollTo({ left: Math.max(0, l - (bar.clientWidth - on.offsetWidth) / 2), behavior: reduced() ? 'auto' : 'smooth' });
}
function renderListBody() { const b = $('#listbody'); if (b) b.innerHTML = listBody(); }

/* ---------- sheets ---------- */
let sheetStack = [];
function openSheet(html, onMount) {
  const ov = document.createElement('div');
  ov.className = 'ov';
  ov.innerHTML = '<div class="sheet" role="dialog" aria-modal="true">' + html + '</div>';
  ov.addEventListener('mousedown', e => { if (e.target === ov) closeSheet(); });
  $('#sheets').appendChild(ov);
  sheetStack.push({ ov, prevFocus: document.activeElement });
  document.documentElement.classList.add('locked');
  if (onMount) onMount(ov.firstChild);
  const first = ov.querySelector('[autofocus]') || ov.querySelector('input,select,textarea,button');
  if (first && window.matchMedia('(min-width:700px)').matches) setTimeout(() => first.focus(), 30);
  return ov.firstChild;
}
function closeSheet() {
  const s = sheetStack.pop(); if (!s) return;
  if (!sheetStack.length) document.documentElement.classList.remove('locked');
  if (reduced()) s.ov.remove();
  else { s.ov.classList.add('closing'); setTimeout(() => s.ov.remove(), 200); }
  if (s.prevFocus && s.prevFocus.focus) try { s.prevFocus.focus(); } catch (e) {}
}
const head = (title, left, right) => '<div class="grab"></div><div class="shead"><div>' + (left || '<button class="nb" data-close>Cancel</button>') + '</div><div class="t">' + esc(title) + '</div><div class="r">' + (right || '') + '</div></div>';
const sw = (id, on, lbl) => '<span class="sw"><input type="checkbox" id="' + id + '"' + (on ? ' checked' : '') + ' aria-label="' + esc(lbl) + '"><span></span></span>';

const HELP = '<div class="help" id="help"><table>' +
  '<tr><td>5/3</td><td>A date (also May 3, 2027-05-03)</td></tr>' +
  '<tr><td>5/3–5/9</td><td>A range (also Mar 6–14)</td></tr>' +
  '<tr><td>1st Mon May</td><td>A rule: 1st–4th or last weekday of a month. Also Easter, Good Friday, Lunar New Year</td></tr>' +
  '<tr><td>~mid-Feb</td><td>Approximate: early, mid or late in a month</td></tr>' +
  '<tr><td>Aug · May–Jun</td><td>A whole month or months, approximate</td></tr>' +
  '<tr><td>Q1 W2 · Q1 W4–W9</td><td>A week or weeks of a quarter (W12 alone = ISO week)</td></tr>' +
  '<tr><td>… 2028</td><td>Add a year for a specific year: Aug 2028, 3/14/2029, 2028 Q3 W2</td></tr>' +
  '<tr><td>~</td><td>Put ~ in front of anything to mark it approximate</td></tr>' +
  '</table><p class="sec small" style="margin:8px 0 0">“Every year” repeats the item yearly. Without it, a date with no year belongs to the year you’re viewing.</p></div>';

function pickYearFor(when, yearly, ctxYear) {
  if (yearly) return null;
  const p = C.parseWhen(when, ctxYear, mode());
  if (!p || p.error || p.explicitYear) return null;
  // one-time item with no year: use the context year unless that date is well in the past
  if (C.add(p.end, 60) < C.today() && ctxYear <= C.today().getUTCFullYear()) return ctxYear + 1;
  return ctxYear;
}

function editItem(id, occYear) {
  const isNew = !id;
  const it = isNew ? { id: uid(), name: '', when: '', yearly: false, year: null, check: '', link: '', tags: ui.tag || '', note: '', star: false, resolved: {}, skipFind: false } : JSON.parse(JSON.stringify(state.items.find(i => i.id === id)));
  const ctxY = occYear || it.year || yearOfContext();
  let calOpen = false, helpOpen = false, calMonth = null, pick = [];
  const months = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const body = () => {
    const p = C.parseWhen(it.when, it.yearly ? ctxY : (it.year || ctxY), mode());
    const py = pickYearFor(it.when, it.yearly, ctxY);
    const p2 = py && py !== ctxY ? C.parseWhen(it.when, py, mode()) : p;
    const showRes = it.yearly && p && !p.error && p.approx;
    const rp = showRes && it.resolved[ctxY] ? C.parseWhen(it.resolved[ctxY], ctxY, mode()) : null;
    return head(isNew ? 'New Item' : 'Edit Item', null, '<button class="nb" data-save style="font-weight:600">' + (isNew ? 'Add' : 'Done') + '</button>') +
      '<div class="grp">' +
      '<div class="f"><label for="e-name">Name</label><input id="e-name" value="' + esc(it.name) + '" placeholder="Paris Fashion Week" autocomplete="off"></div>' +
      '<div class="f"><label for="e-when">When</label><input id="e-when" value="' + esc(it.when) + '" placeholder="~early Mar" autocomplete="off" aria-describedby="e-prev"><button class="ibtn" data-act="calt" aria-label="Pick on a calendar" aria-pressed="' + calOpen + '">' + ic('cal', 's') + '</button><button class="ibtn" data-act="helpt" aria-label="Date formats" aria-pressed="' + helpOpen + '">' + ic('help', 's') + '</button></div>' +
      '<div class="fnote ' + (p ? (p.error ? 'bad' : 'ok') : '') + '" id="e-prev" aria-live="polite">' + (p ? esc(p.error ? p.error : '→ ' + C.describe(p2 && !p2.error ? p2 : p) + (it.yearly && !p.explicitYear ? ' · every year' : '')) : 'Type a date, a rule, or something approximate') + '</div>' +
      '</div>' +
      (helpOpen ? HELP : '') + (calOpen ? '<div id="calbox">' + calHtml() + '</div>' : '') +
      '<div class="cap">Options</div><div class="grp">' +
      '<div class="f"><span class="lb" id="l-yr">Every year</span>' + sw('e-yearly', it.yearly, 'Every year') + '</div>' +
      '<div class="f"><span class="lb">Show in Quarter Map</span>' + sw('e-star', it.star, 'Show in Quarter Map') + '</div>' +
      '<div class="f"><span class="lb">Skip in Find dates</span>' + sw('e-skip', it.skipFind, 'Skip in Find dates') + '</div>' +
      '<div class="fnote">Quarter Map: also list it in the Year page summary. Skip: leave it out of Find dates even while approximate.</div>' +
      '</div>' +
      (showRes ? '<div class="cap">Exact dates for ' + ctxY + '</div><div class="grp"><div class="f"><label for="e-res">' + ctxY + '</label><input id="e-res" value="' + esc(it.resolved[ctxY] || '') + '" placeholder="e.g. 3/2–3/10" autocomplete="off"></div><div class="fnote ' + (rp ? (rp.error ? 'bad' : 'ok') : '') + '" id="e-resp">' + (rp ? esc(rp.error || '→ ' + C.describe(rp)) : 'Fill in once the real dates are announced. Next year goes back to ' + esc(it.when) + '.') + '</div></div>' : '') +
      '<div class="cap">Details</div><div class="grp">' +
      '<div class="f"><label for="e-check">Check in</label><select id="e-check">' + months.map(m => '<option value="' + m + '"' + (it.check === m ? ' selected' : '') + '>' + (m || 'None') + '</option>').join('') + '</select></div>' +
      '<div class="f"><label for="e-link">Link</label><input id="e-link" type="url" value="' + esc(it.link) + '" placeholder="https://" autocomplete="off" inputmode="url"></div>' +
      '<div class="f"><label for="e-tags">Tags</label><input id="e-tags" value="' + esc(it.tags) + '" placeholder="fashion, M2" autocomplete="off"></div>' +
      '<div class="f"><label for="e-note">Note</label><input id="e-note" value="' + esc(it.note) + '" placeholder="Shown after the name in Maps" autocomplete="off"></div>' +
      '</div>' +
      (it.link ? '<div class="btns"><a class="btn" href="' + esc(safeUrl(it.link)) + '" target="_blank" rel="noopener">' + ic('link', 's') + 'Open link</a></div>' : '') +
      (!isNew ? '<div class="btns" style="margin-top:22px"><button class="btn red" data-del style="width:100%">Delete item</button></div>' : '<div class="btns" style="margin-top:22px"><button class="btn" data-act="pastelist" style="width:100%">Paste a list instead</button></div>');
  };
  function calHtml() {
    if (!calMonth) {
      const p = C.parseWhen(it.when, ctxY, mode());
      const d = p && !p.error ? p.start : C.D(ctxY, C.today().getUTCMonth(), 1);
      calMonth = C.D(d.getUTCFullYear(), d.getUTCMonth(), 1);
    }
    const y = calMonth.getUTCFullYear(), m = calMonth.getUTCMonth(), n = C.dim(y, m), off = (calMonth.getUTCDay() + 6) % 7, t = C.today();
    let g = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => '<div class="dw">' + d.slice(0, 1) + '</div>').join('');
    for (let i = 0; i < off; i++) g += '<div></div>';
    for (let d = 1; d <= n; d++) {
      const dt = C.D(y, m, d);
      const sel = pick.some(x => +x === +dt), inr = pick.length === 2 && dt > pick[0] && dt < pick[1];
      g += '<button data-day="' + C.ymd(dt) + '" class="' + (sel ? 'sel' : inr ? 'in' : (+dt === +t ? 'td' : '')) + '" aria-label="' + C.dmd(dt) + '">' + d + '</button>';
    }
    const M = C.MONS[m];
    return '<div class="cal"><div class="calh"><button class="ibtn" data-cal="-1" aria-label="Previous month">' + ic('cl', 's') + '</button><span>' + C.MONL[m] + ' ' + y + '</span><button class="ibtn" data-cal="1" aria-label="Next month">' + ic('cr', 's') + '</button></div><div class="calg">' + g + '</div>' +
      '<div class="calchips"><button class="chip" data-appx="~early ' + M + '">early ' + M + '</button><button class="chip" data-appx="~mid-' + M + '">mid ' + M + '</button><button class="chip" data-appx="~late ' + M + '">late ' + M + '</button><button class="chip" data-appx="' + M + '">all of ' + M + '</button></div>' +
      '<p class="sec small" style="margin:8px 2px 0">Tap one day for a date, a second day for a range.</p></div>';
  }
  function yr(dt) { return (!it.yearly && dt.getUTCFullYear() !== ctxY) ? dt.getUTCFullYear() : null; }
  function setFromPick() {
    if (!pick.length) return;
    const a = pick[0], b = pick[1];
    let s = C.md(a);
    if (b) s += '–' + C.md(b);
    const y = yr(b || a); if (y) s += '/' + y;
    it.when = s;
  }
  function readForm(el) {
    it.name = $('#e-name', el).value.trim();
    it.when = $('#e-when', el).value.trim();
    it.yearly = $('#e-yearly', el).checked;
    it.star = $('#e-star', el).checked;
    it.skipFind = $('#e-skip', el).checked;
    it.check = $('#e-check', el).value;
    it.link = $('#e-link', el).value.trim();
    it.tags = $('#e-tags', el).value.trim();
    it.note = $('#e-note', el).value.trim();
    const r = $('#e-res', el); if (r) { if (r.value.trim()) it.resolved[ctxY] = r.value.trim(); else delete it.resolved[ctxY]; }
  }
  const el = openSheet(body());
  const rerender = (focusId) => {
    const pos = focusId && $('#' + focusId, el) ? $('#' + focusId, el).selectionStart : null;
    const st = el.scrollTop;
    el.innerHTML = body(); el.scrollTop = st;
    if (focusId) { const f = $('#' + focusId, el); if (f) { f.focus(); if (pos != null && f.setSelectionRange) try { f.setSelectionRange(pos, pos); } catch (e) {} } }
  };
  el.addEventListener('input', e => {
    if (e.target.id === 'e-when') {
      it.when = e.target.value;
      const p = C.parseWhen(it.when, it.yearly ? ctxY : ctxY, mode());
      const py = pickYearFor(it.when, it.yearly, ctxY);
      const p2 = py && py !== ctxY ? C.parseWhen(it.when, py, mode()) : p;
      const n = $('#e-prev', el);
      n.className = 'fnote ' + (p ? (p.error ? 'bad' : 'ok') : '');
      n.textContent = p ? (p.error ? p.error : '→ ' + C.describe(p2 && !p2.error ? p2 : p) + (it.yearly && !p.explicitYear ? ' · every year' : '')) : 'Type a date, a rule, or something approximate';
    }
    if (e.target.id === 'e-res') {
      const v = e.target.value.trim(), p = v ? C.parseWhen(v, ctxY, mode()) : null, n = $('#e-resp', el);
      n.className = 'fnote ' + (p ? (p.error ? 'bad' : 'ok') : '');
      n.textContent = p ? (p.error || '→ ' + C.describe(p)) : 'Fill in once the real dates are announced.';
    }
  });
  el.addEventListener('change', e => {
    if (e.target.id === 'e-yearly') { readForm(el); rerender(); }
  });
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-close')) { closeSheet(); return; }
    if (b.dataset.act === 'pastelist') { closeSheet(); setTimeout(pasteSheet, reduced() ? 0 : 120); return; }
    if (b.dataset.act === 'calt') { readForm(el); calOpen = !calOpen; pick = []; calMonth = null; rerender(); return; }
    if (b.dataset.act === 'helpt') { readForm(el); helpOpen = !helpOpen; rerender(); return; }
    if (b.dataset.cal) { readForm(el); calMonth = C.D(calMonth.getUTCFullYear(), calMonth.getUTCMonth() + +b.dataset.cal, 1); rerender(); return; }
    if (b.dataset.day) {
      readForm(el);
      const d = C.fromYmd(b.dataset.day);
      if (pick.length !== 1) pick = [d];
      else if (+d === +pick[0]) pick = [d];
      else pick = d < pick[0] ? [d, pick[0]] : [pick[0], d];
      setFromPick(); rerender(); return;
    }
    if (b.dataset.appx) {
      readForm(el);
      let s = b.dataset.appx; const y = yr(calMonth); if (y) s += ' ' + y;
      it.when = s; pick = []; rerender(); return;
    }
    if (b.hasAttribute('data-save')) {
      readForm(el);
      if (!it.name) { toast('Add a name first'); $('#e-name', el).focus(); return; }
      const p = C.parseWhen(it.when, ctxY, mode());
      if (it.when && p && p.error) { toast('Check the date format'); $('#e-when', el).focus(); return; }
      it.year = pickYearFor(it.when, it.yearly, ctxY);
      if (!it.when) it.year = null;
      it.updated = now();
      if (isNew) state.items.push(it); else state.items[state.items.findIndex(i => i.id === it.id)] = it;
      state.touched = true;
      save(); closeSheet(); render(); toast(isNew ? 'Added' : 'Saved');
      return;
    }
    if (b.hasAttribute('data-del')) {
      const real = state.items.find(i => i.id === it.id);
      real.deleted = true; real.updated = now(); state.touched = true;
      save(); closeSheet(); render();
      toast('Deleted “' + real.name + '”', 'Undo', () => { real.deleted = false; real.updated = now(); save(); render(); });
    }
  });
  el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); el.querySelector('[data-save]').click(); } });
}
// keep line breaks (including a trailing one) but drop stray spaces
function cleanNote(v) { return String(v || '').replace(/^\s+/, '').replace(/[ \t]+$/gm, '').replace(/\n{3,}$/, '\n\n'); }
function safeUrl(u) { u = String(u || '').trim(); if (!/^https?:\/\//i.test(u)) u = 'https://' + u; return /^https?:\/\/[^\s"'<>]+$/i.test(u) ? u : '#'; }

function editWeek(key) {
  const Y = ui.year, q = ui.q, S = state.settings;
  const wr = C.weekRows(state, Y, q);
  const idx = wr.rows.findIndex(x => x.w.key === key); if (idx < 0) return;
  const x = wr.rows[idx];
  const d = Object.assign({}, state.weeks[key] || {});
  const later = wr.rows.slice(idx + 1);
  const html = () => head('Q' + q + ' · ' + x.label + ' · ' + x.dates, null, '<button class="nb" data-save style="font-weight:600">Done</button>') +
    '<div class="grp">' + S.weekFields.map((f, i) => {
      const opts = f.options.slice(); if (d[f.name] && !opts.includes(d[f.name])) opts.push(d[f.name]);
      return '<div class="f"><label for="w-' + i + '">' + esc(f.name) + '</label><select id="w-' + i + '" data-field="' + esc(f.name) + '"><option value="">—</option>' + opts.map(o => '<option' + (d[f.name] === o ? ' selected' : '') + '>' + esc(o) + '</option>').join('') + '<option value="__new">Other…</option></select></div>';
    }).join('') +
    '<div class="f col"><label for="w-note" class="small sec" style="padding-top:6px">Week note</label><textarea id="w-note" rows="3" placeholder="Plans for this week (items from your list are added automatically)">' + esc(d.note || '') + '</textarea></div></div>' +
    (later.length ? '<div class="cap">Apply Mode and other fields to</div><div class="grp"><div class="f"><label for="w-span">Weeks</label><select id="w-span"><option value="">This week only</option>' + later.map(l => '<option value="' + l.w.key + '">Through ' + l.label + ' (' + l.dates + ')</option>').join('') + '</select></div></div>' : '') +
    (x.auto.length ? '<div class="cap">From your list</div><div class="grp">' + x.auto.map(a => '<div class="row"><span class="sec small">' + esc(a.d || a.s) + '</span></div>').join('') + '</div>' : '');
  const el = openSheet(html());
  el.addEventListener('change', e => {
    if (e.target.value === '__new') {
      const v = (window.prompt('New option for ' + e.target.dataset.field) || '').trim();
      if (v) {
        const f = S.weekFields.find(f => f.name === e.target.dataset.field);
        if (!f.options.includes(v)) { f.options.push(v); S.updated = now(); }
        d[f.name] = v;
      }
      const note = $('#w-note', el).value; readSel(); d.note = note;
      el.innerHTML = html();
    }
  });
  function readSel() { el.querySelectorAll('select[data-field]').forEach(s => { if (s.value !== '__new') d[s.dataset.field] = s.value; }); }
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-close')) return closeSheet();
    if (b.hasAttribute('data-save')) {
      readSel(); d.note = cleanNote($('#w-note', el).value); d.updated = now();
      state.weeks[key] = d; state.touched = true;
      const span = $('#w-span', el) ? $('#w-span', el).value : '';
      if (span) {
        const end = wr.rows.findIndex(r => r.w.key === span);
        for (let i = idx + 1; i <= end; i++) {
          const k = wr.rows[i].w.key, o = Object.assign({}, state.weeks[k] || {});
          S.weekFields.forEach(f => { o[f.name] = d[f.name]; });
          o.updated = now(); state.weeks[k] = o;
        }
      }
      save(); closeSheet(); render(); toast('Saved');
    }
  });
}

function editQuarter(key) {
  const S = state.settings, d = Object.assign({}, state.quarters[key] || {});
  const [Y, Q] = key.split('-Q');
  const el = openSheet(head(Y + ' · Q' + Q, null, '<button class="nb" data-save style="font-weight:600">Done</button>') +
    '<div class="grp">' + S.quarterFields.map((f, i) => '<div class="f"><label for="q-' + i + '">' + esc(f.name) + '</label><input id="q-' + i + '" data-field="' + esc(f.name) + '" value="' + esc(d[f.name] || '') + '" autocomplete="off"></div>').join('') +
    '<div class="f col"><label for="q-note" class="small sec" style="padding-top:6px">Quarter note</label><textarea id="q-note" rows="4" placeholder="Characteristics, context">' + esc(d.note || '') + '</textarea></div></div>' +
    '<p class="sec small" style="padding:8px 16px">Items marked “Show in Quarter Map” are added to Notes automatically.</p>' +
    '<div class="btns"><button class="btn" data-open>Open Week Map</button></div>');
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-close')) return closeSheet();
    if (b.hasAttribute('data-open')) { closeSheet(); ui.year = +Y; ui.q = +Q; ui.view = 'quarter'; render(); return; }
    if (b.hasAttribute('data-save')) {
      el.querySelectorAll('input[data-field]').forEach(i => { d[i.dataset.field] = i.value.trim(); });
      d.note = cleanNote($('#q-note', el).value); d.updated = now();
      state.quarters[key] = d; state.touched = true; save(); closeSheet(); render(); toast('Saved');
    }
  });
}

/* ---------- prompt & import ---------- */
function promptSheet() {
  let Y = ui.year;
  const off = new Set();          // unticked for this session
  let proposals = [];
  const open = () => {
    const occ = C.allOccurrences(items(), C.D(Y, 0, 1), C.D(Y, 11, 31), mode()).filter(o => o.approx && !o.resolved && o.start.getUTCFullYear() === Y && !o.item.skipFind);
    const seen = new Set(), list = [];
    occ.forEach(o => { if (!seen.has(o.item.id)) { seen.add(o.item.id); list.push(o); } });
    items().filter(i => !i.when && !i.skipFind).forEach(i => list.push({ item: i, undated: true }));
    return list;
  };
  const lbl = o => o.undated ? 'no date yet' : C.label(o);
  const promptText = list => 'Find the ' + Y + ' dates for the events below. Check official sources.\n' +
    'Reply with one line per event in exactly this format, and nothing else:\n' +
    'Name | ' + Y + ' date | usual timing | source\n' +
    'Only give dates for ' + Y + ' specifically, never a past year. Write them with the year: M/D/YYYY or M/D/YYYY–M/D/YYYY.\n' +
    'If the ' + Y + ' dates are not officially announced yet, write TBA. Do not guess from memory.\n' +
    'Write usual timing like: early Mar, mid-Feb, late Jan, Aug, or 1st Mon May.\n' +
    'Keep each name exactly as written below.\n\n' +
    list.map(o => '- ' + o.item.name + (o.undated ? '' : ' (usually ' + C.label(o).replace(/^~/, '') + ')')).join('\n');
  const html = () => {
    const list = open(), on = list.filter(o => !off.has(o.item.id));
    return head('Find dates · ' + Y, '<button class="nb" data-close>Close</button>') +
      '<div class="grp"><div class="f"><label for="p-y">Year</label><select id="p-y">' + [Y - 1, Y, Y + 1, Y + 2].map(y => '<option' + (y === Y ? ' selected' : '') + '>' + y + '</option>').join('') + '</select></div></div>' +
      (list.length ?
        '<div class="cap">1 · Choose what to look up</div><div class="grp">' + list.map(o => '<label class="row tap" style="cursor:pointer"><input type="checkbox" data-pick="' + o.item.id + '"' + (off.has(o.item.id) ? '' : ' checked') + ' style="width:20px;height:20px;accent-color:var(--ac);flex:none"><div class="main"><div class="nm">' + esc(o.item.name) + '</div></div><span class="rt it">' + esc(lbl(o)) + '</span></label>').join('') + '</div>' +
        '<div class="fnote">Untick to leave something out this time. To leave it out for good, turn on “Skip in Find dates” on the item.</div>' +
        '<div class="cap">2 · Copy this into Claude</div><textarea class="code" id="p-text" readonly aria-label="Prompt">' + esc(promptText(on)) + '</textarea>' +
        '<div class="btns"><button class="btn pri" data-copyp' + (on.length ? '' : ' aria-disabled="true"') + '>' + ic('copy', 's') + 'Copy prompt (' + on.length + ')</button></div>'
        : '<div class="empty">Nothing approximate left in ' + Y + '. Items with real dates, or set to skip, aren’t included.</div>') +
      '<div class="cap">' + (list.length ? '3' : '1') + ' · Paste the reply</div>' +
      '<textarea class="code" id="p-in" placeholder="Paris Fashion Week | 3/2–3/10 | fhcm.paris" aria-label="Reply to import"></textarea>' +
      '<div class="btns"><button class="btn" data-match>Review matches</button></div>' +
      '<div id="p-out">' + propHtml() + '</div>';
  };
  function propHtml() {
    if (!proposals.length) return '';
    return '<div class="cap">Approve</div><div class="grp">' + proposals.map((p, i) =>
      '<div class="row"><div class="main"><div class="nm">' + esc(p.item ? p.item.name + (p.hint ? ' · ' + p.hint : '') : p.name) + '</div><div class="meta"' + (p.err ? ' style="color:var(--red)"' : p.warn ? ' style="color:#c77700"' : '') + '>' + esc(p.err || (p.desc + (p.src ? ' · ' + p.src : ''))) + '</div></div>' +
      (p.done ? '<span class="ac small">Added</span>' : p.err ? '' : '<button class="btn pri" data-ok="' + i + '" style="height:32px;padding:0 12px">Approve</button><button class="btn" data-skip="' + i + '" style="height:32px;padding:0 12px">Skip</button>') + '</div>').join('') + '</div>' +
      (proposals.some(p => !p.err && !p.done) ? '<div class="btns"><button class="btn" data-okall>Approve all</button></div>' : '');
  }
  // turn "late Jan" / "1st Mon May" / "August" into a When pattern, or '' if unreadable
  function usualWhen(u) {
    u = String(u || '').trim().replace(/^usually\s+/i, '').replace(/^~/, '');
    if (!u || /tba|tbd|unknown|varies/i.test(u)) return '';
    let p = C.parseWhen(u, Y, mode());
    if (p && !p.error && p.explicitYear == null && (p.kind === 'rule' || p.kind === 'window' || p.kind === 'month')) return p.kind === 'rule' ? u : '~' + u;
    p = C.parseWhen('~' + u, Y, mode());
    if (p && !p.error && p.explicitYear == null) return '~' + u;
    return '';
  }
  // pick the best item for a reply line: same name, approximate in Y, nearest to the proposed date
  function matchItem(name, p) {
    const nm = name.toLowerCase().trim();
    let cands = items().filter(i => i.name.toLowerCase() === nm);
    if (!cands.length) cands = items().filter(i => i.name.toLowerCase().startsWith(nm) || nm.startsWith(i.name.toLowerCase()));
    if (!cands.length) cands = items().filter(i => nm.length > 3 && (i.name.toLowerCase().includes(nm) || nm.includes(i.name.toLowerCase())));
    if (!cands.length) return null;
    if (!p || cands.length === 1) return cands[0];
    let best = null, bestD = Infinity;
    cands.forEach(it => {
      C.occurrences(it, C.D(Y, 0, 1), C.D(Y, 11, 31), mode()).forEach(o => {
        const mid = (o.start.getTime() + o.end.getTime()) / 2, d = Math.abs(mid - p.start.getTime()) - (o.approx && !o.resolved ? 1e12 : 0);
        if (d < bestD) { bestD = d; best = it; }
      });
    });
    return best || cands[0];
  }
  const el = openSheet(html());
  const re = () => { const st = el.scrollTop, inp = $('#p-in', el) ? $('#p-in', el).value : ''; el.innerHTML = html(); el.scrollTop = st; if (inp) $('#p-in', el).value = inp; };
  el.addEventListener('change', e => {
    if (e.target.id === 'p-y') { Y = +e.target.value; proposals = []; off.clear(); re(); return; }
    if (e.target.dataset.pick) { if (e.target.checked) off.delete(e.target.dataset.pick); else off.add(e.target.dataset.pick); re(); }
  });
  el.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-close')) return closeSheet();
    if (b.hasAttribute('data-copyp')) { if (b.getAttribute('aria-disabled')) { toast('Tick at least one item'); return; } await copy($('#p-text', el).value); return; }
    if (b.hasAttribute('data-match')) {
      const txt = $('#p-in', el).value;
      proposals = txt.split('\n').map(l => l.trim().replace(/^[-*•]\s*/, '')).filter(l => l.includes('|')).map(l => {
        const parts = l.split('|').map(x => (x || '').trim());
        const name = parts[0], date = parts[1];
        let usual = '', src = '';
        if (parts.length >= 4) { usual = parts[2]; src = parts[3]; }
        else if (parts.length === 3) { if (/^(https?:\/\/)?[\w-]+(\.[\w-]+)+/i.test(parts[2])) src = parts[2]; else usual = parts[2]; }
        const uw = usualWhen(usual);
        const unknown = !date || /tba|tbd|unknown|not announced/i.test(date);
        const p = unknown ? null : C.parseWhen(date, Y, mode());
        const item = matchItem(name, p && !p.error ? p : null);
        if (!item) return { name, err: 'No matching item in your list' };
        const needsUsual = !item.when;
        if (unknown) return needsUsual && uw ? { item, usual: uw, desc: 'Every year ' + uw.replace(/^~/, '') + ' · ' + Y + ' not announced yet', src } : { item, err: 'Not announced yet' + (needsUsual ? ' (and no usual timing given)' : '') };
        if (!p || p.error) return { item, err: 'Could not read “' + date + '”' };
        if (p.start.getUTCFullYear() !== Y && p.end.getUTCFullYear() !== Y) return { item, err: 'These are ' + p.start.getUTCFullYear() + ' dates, not ' + Y };
        const same = items().filter(i => i.name.toLowerCase() === item.name.toLowerCase()).length > 1;
        const occ = same ? C.occurrences(item, C.D(Y, 0, 1), C.D(Y, 11, 31), mode())[0] : null;
        const warn = /\d{4}/.test(date) ? '' : 'No year given, so check it’s really ' + Y + ' · ';
        return { item, date, usual: needsUsual ? uw : '', desc: warn + C.describe(p) + (needsUsual && uw ? ' · every year ' + uw.replace(/^~/, '') : ''), src, warn: !!warn, hint: occ ? 'usually ' + C.label(occ).replace(/^~/, '') : '' };
      });
      if (!proposals.length) toast('Paste lines like: Name | 3/2–3/10 | source');
      $('#p-out', el).innerHTML = propHtml(); return;
    }
    const apply = i => {
      const p = proposals[i]; if (!p || p.err || p.done) return;
      const it = state.items.find(x => x.id === p.item.id);
      if (!it.when && p.usual) { it.when = p.usual; it.yearly = true; it.year = null; if (p.date) it.resolved[Y] = p.date; }
      else if (it.yearly) it.resolved[Y] = p.date;
      else { it.when = p.date; it.year = Y; }
      if (p.src && !it.link && /^(https?:\/\/)?[\w-]+(\.[\w-]+)+\S*$/i.test(p.src) && !/wikipedia\.org/i.test(p.src)) it.link = p.src;
      it.updated = now(); p.done = true; state.touched = true;
    };
    const after = () => { save(); render(); const keep = $('#p-in', el).value; const st = el.scrollTop; el.innerHTML = html(); el.scrollTop = st; $('#p-in', el).value = keep; };
    if (b.dataset.ok) { apply(+b.dataset.ok); after(); return; }
    if (b.dataset.skip) { proposals.splice(+b.dataset.skip, 1); $('#p-out', el).innerHTML = propHtml(); return; }
    if (b.hasAttribute('data-okall')) { proposals.forEach((_, i) => apply(i)); after(); toast('Dates added'); }
  });
}


/* ---------- paste a list ---------- */
function splitLine(l) {
  l = l.trim().replace(/^[-*•]\s+/, '');
  if (!l) return null;
  const seps = [' — ', ' – ', ' | ', '\t', ' - ', ': '];
  let best = -1, sep = '';
  seps.forEach(x => { const i = l.indexOf(x); if (i > 0 && (best < 0 || i < best)) { best = i; sep = x; } });
  if (best < 0) return { name: l, when: '', tags: '' };
  const name = l.slice(0, best).trim(), rest = l.slice(best + sep.length);
  const more = rest.split(/\s+[—–|]\s+|\t/);
  return { name, when: (more[0] || '').trim(), tags: (more[1] || '').trim() };
}
function pasteSheet() {
  const ctxY = ui.year;
  let rows = [], text = '';
  const parse = () => {
    rows = text.split('\n').map(splitLine).filter(Boolean).map(r => {
      const p = r.when ? C.parseWhen(r.when, ctxY, mode()) : null;
      const recurring = !!(p && !p.error && !p.explicitYear && (p.kind === 'rule' || p.kind === 'window' || p.kind === 'month'));
      return Object.assign(r, { p, yearly: recurring });
    });
  };
  const preview = () => !rows.length ? '' :
    '<div class="cap">Preview · ' + rows.length + ' item' + (rows.length === 1 ? '' : 's') + '</div><div class="grp">' + rows.map((r, i) =>
      '<div class="row"><div class="main"><div class="nm">' + esc(r.name) + (r.tags ? '<span class="tagpill">' + esc(r.tags) + '</span>' : '') + '</div><div class="meta"' + (r.p && r.p.error ? ' style="color:var(--red)"' : '') + '>' + esc(!r.when ? 'No date yet · Find dates can look it up' : r.p.error ? 'Can’t read “' + r.when + '” · will be added without a date' : C.describe(r.p)) + '</div></div>' +
      (r.when && !(r.p && r.p.error) && !r.p.explicitYear ? '<label class="small sec" style="display:flex;align-items:center;gap:6px;white-space:nowrap"><input type="checkbox" data-yr="' + i + '"' + (r.yearly ? ' checked' : '') + ' style="width:18px;height:18px;accent-color:var(--ac)">every year</label>' : '') + '</div>').join('') + '</div>' +
    '<div class="btns"><button class="btn pri" data-addall style="width:100%">Add ' + rows.length + ' item' + (rows.length === 1 ? '' : 's') + '</button></div>';
  const html = () => head('Paste a list', null, '') +
    '<textarea class="code" id="pl-in" placeholder="Sundance Film Festival — ~late Jan\nArmory Show\nMet Gala — 1st Mon May — fashion\nFly to NYC — 3/6" aria-label="One item per line" style="min-height:150px">' + esc(text) + '</textarea>' +
    '<div class="fnote">One item per line: <b>Name — When — tags</b>. When and tags are optional; a dash, | or tab works as the separator. Items with no date go to No date yet, ready for Find dates.</div>' +
    '<div id="pl-prev">' + preview() + '</div>';
  const el = openSheet(html());
  let t;
  el.addEventListener('input', e => { if (e.target.id === 'pl-in') { text = e.target.value; clearTimeout(t); t = setTimeout(() => { parse(); $('#pl-prev', el).innerHTML = preview(); }, 150); } });
  el.addEventListener('change', e => { if (e.target.dataset.yr) rows[+e.target.dataset.yr].yearly = e.target.checked; });
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-close')) return closeSheet();
    if (b.hasAttribute('data-addall')) {
      let n = 0;
      rows.forEach(r => {
        const bad = r.p && r.p.error;
        const it = { id: uid(), name: r.name, when: bad ? '' : r.when, yearly: !bad && r.yearly, year: null, check: '', link: '', tags: r.tags, note: bad ? 'was: ' + r.when : '', star: false, skipFind: false, resolved: {}, updated: now() };
        it.year = it.when ? pickYearFor(it.when, it.yearly, ctxY) : null;
        state.items.push(it); n++;
      });
      state.touched = true; save(); closeSheet(); render(); toast('Added ' + n + ' item' + (n === 1 ? '' : 's'));
    }
  });
}

/* ---------- settings ---------- */
function settingsSheet() {
  const S = JSON.parse(JSON.stringify(state.settings));
  const colsHtml = (arr, name) => arr.map((c, i) => '<div class="colrow"><input type="checkbox" data-con="' + name + ':' + i + '"' + (c.on ? ' checked' : '') + ' aria-label="Show column"><input type="text" data-clabel="' + name + ':' + i + '" value="' + esc(c.label) + '" aria-label="Column name"><span class="sec small">' + esc(c.key.startsWith('f:') ? 'field' : c.key) + '</span><button class="ibtn" data-up="' + name + ':' + i + '" aria-label="Move up">↑</button><button class="ibtn" data-dn="' + name + ':' + i + '" aria-label="Move down">↓</button></div>').join('');
  const html = () => head('Settings', '<button class="nb" data-close>Cancel</button>', '<button class="nb" data-save style="font-weight:600">Done</button>') +
    '<div class="cap first">Sync with Google Sheet</div><div class="grp">' +
    '<div class="f"><label for="s-url">Script URL</label><input id="s-url" value="' + esc(S.sync.url) + '" placeholder="https://script.google.com/…/exec" autocomplete="off"></div>' +
    '<div class="f"><label for="s-key">Key</label><input id="s-key" value="' + esc(S.sync.key) + '" placeholder="Your private key" autocomplete="off"></div>' +
    '</div><div class="fnote">' + esc(syncInfo.status === 'err' ? syncInfo.msg : syncInfo.status === 'ok' ? 'Synced.' : 'See SETUP.md for the 10-minute setup. Leave blank to keep data on this device only.') + '</div>' +
    '<div class="btns"><button class="btn" data-syncnow>' + ic('sync', 's') + 'Sync now</button></div>' +
    '<div class="cap">Quarters</div><div class="grp"><div class="f"><label for="s-q">Quarters</label><select id="s-q"><option value="iso13"' + (S.quarters === 'iso13' ? ' selected' : '') + '>13 ISO weeks</option><option value="calendar"' + (S.quarters === 'calendar' ? ' selected' : '') + '>Calendar</option></select></div></div>' +
    '<div class="cap">Week fields</div><div class="grp">' + S.weekFields.map((f, i) => '<div class="f col"><div style="display:flex;gap:8px;align-items:center"><input data-wfn="' + i + '" value="' + esc(f.name) + '" aria-label="Field name" style="text-align:left;font-weight:600"><button class="ibtn" data-wfdel="' + i + '" aria-label="Remove field" style="color:var(--red)">✕</button></div><textarea data-wfo="' + i + '" rows="3" aria-label="Options, one per line" style="text-align:left">' + esc(f.options.join('\n')) + '</textarea></div>').join('') +
    '</div><div class="btns"><button class="btn" data-wfadd>Add week field</button></div>' +
    '<div class="cap">Quarter fields</div><div class="grp"><div class="f"><label for="s-qf">Fields</label><input id="s-qf" value="' + esc(S.quarterFields.map(f => f.name).join(', ')) + '" placeholder="Role, Modes"></div></div>' +
    '<div class="cap">Week Map columns</div><div class="grp">' + colsHtml(S.weekCols, 'weekCols') + '</div>' +
    '<div class="cap">Quarter Map columns</div><div class="grp">' + colsHtml(S.quarterCols, 'quarterCols') + '</div>' +
    '<div class="cap">Copying</div><div class="grp">' +
    '<div class="f"><label for="s-page">Page link</label><input id="s-page" value="' + esc(S.pagePattern) + '" placeholder="[[{year}-Q{q}]]"></div>' +
    '<div class="f"><label for="s-sep">Separator</label><input id="s-sep" value="' + esc(String(S.sep || '•').trim()) + '" placeholder="•"></div>' +
    '<div class="f"><span class="lb">Bold week label</span>' + sw('s-bold', S.boldWeek, 'Bold week label') + '</div>' +
    '<div class="f"><span class="lb">Highlight weeks</span>' + sw('s-mk', S.markers.on, 'Highlight current and past weeks') + '</div>' +
    '<div class="f"><label for="s-cur">Current week</label><input id="s-cur" value="' + esc(S.markers.current) + '"></div>' +
    '<div class="f"><label for="s-past">Past weeks</label><input id="s-past" value="' + esc(S.markers.past) + '"></div>' +
    '</div><div class="fnote">The Separator goes between your note and each item in both Maps (spaces are added for you). End a week or quarter note with a line break to start the items on a new line instead.</div><div class="fnote">Highlighted weeks copy as ==' + esc(S.markers.current) + 'W6== for Obsidian. Highlights reflect the day you copy.</div>' +
    '<div class="cap">Backup</div><div class="btns"><button class="btn" data-export>Export backup</button><label class="btn" style="cursor:pointer">Import backup<input type="file" id="s-imp" accept="application/json,.json" class="sr"></label></div>' +
    '<div class="btns"><button class="btn red" data-erase>Erase everything on this device</button></div>' +
    '<p class="sec small" style="padding:4px 4px 0">Radar v1.7 · Keyboard: N new item · / search · ← → previous/next · Esc close</p>';
  const el = openSheet(html());
  function read() {
    S.sync.url = $('#s-url', el).value.trim(); S.sync.key = $('#s-key', el).value.trim();
    S.quarters = $('#s-q', el).value;
    el.querySelectorAll('[data-wfn]').forEach(inp => { S.weekFields[+inp.dataset.wfn].newName = inp.value.trim(); });
    el.querySelectorAll('[data-wfo]').forEach(t => { S.weekFields[+t.dataset.wfo].options = t.value.split('\n').map(s => s.trim()).filter(Boolean); });
    S.quarterFieldsNew = $('#s-qf', el).value.split(',').map(s => s.trim()).filter(Boolean);
    el.querySelectorAll('[data-con]').forEach(c => { const [n, i] = c.dataset.con.split(':'); S[n][+i].on = c.checked; });
    el.querySelectorAll('[data-clabel]').forEach(c => { const [n, i] = c.dataset.clabel.split(':'); S[n][+i].label = c.value; });
    S.pagePattern = $('#s-page', el).value; S.sep = ' ' + (($('#s-sep', el).value || '').trim() || '•') + ' ';
    S.boldWeek = $('#s-bold', el).checked; S.markers.on = $('#s-mk', el).checked;
    S.markers.current = $('#s-cur', el).value; S.markers.past = $('#s-past', el).value;
  }
  const re = () => { const st = el.scrollTop; el.innerHTML = html(); el.scrollTop = st; };
  el.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-close')) return closeSheet();
    const mv = (key, d) => { read(); const [n, i] = key.split(':'); const a = S[n], j = +i + d; if (j < 0 || j >= a.length) return; [a[+i], a[j]] = [a[j], a[+i]]; applyFieldRenames(); re(); };
    if (b.dataset.up) return mv(b.dataset.up, -1);
    if (b.dataset.dn) return mv(b.dataset.dn, 1);
    if (b.hasAttribute('data-wfadd')) { read(); applyFieldRenames(); const nm = 'Field ' + (S.weekFields.length + 1); S.weekFields.push({ name: nm, options: [] }); S.weekCols.splice(S.weekCols.length - 1, 0, { key: 'f:' + nm, label: nm, on: true }); re(); return; }
    if (b.dataset.wfdel) { read(); applyFieldRenames(); const f = S.weekFields.splice(+b.dataset.wfdel, 1)[0]; S.weekCols = S.weekCols.filter(c => c.key !== 'f:' + f.name); re(); return; }
    if (b.hasAttribute('data-syncnow')) { read(); commit(); await syncNow(true); re(); return; }
    if (b.hasAttribute('data-export')) { exportBackup(); return; }
    if (b.hasAttribute('data-erase')) {
      if (window.confirm('Erase all Radar data on this device? Your Google Sheet (if connected) is not touched.')) { localStorage.removeItem(LS); state = seed(); state.items = []; state.weeks = {}; state.quarters = {}; save(true); closeSheet(); render(); toast('Erased'); }
      return;
    }
    if (b.hasAttribute('data-save')) { read(); commit(); closeSheet(); render(); toast('Settings saved'); scheduleSync(); }
  });
  el.addEventListener('change', e => {
    if (e.target.id === 's-imp' && e.target.files[0]) {
      const r = new FileReader();
      r.onload = () => { try { const d = JSON.parse(r.result); if (!d.items) throw 0; state = normalize(d); state.touched = true; state.settings.updated = now(); save(); closeSheet(); render(); toast('Backup imported'); } catch (x) { toast('That file is not a Radar backup'); } };
      r.readAsText(e.target.files[0]);
    }
  });
  function applyFieldRenames() {
    S.weekFields.forEach(f => {
      if (f.newName && f.newName !== f.name) {
        const old = f.name, nn = f.newName;
        S.weekCols.forEach(c => { if (c.key === 'f:' + old) { c.key = 'f:' + nn; if (c.label === old) c.label = nn; } });
        S._renames = (S._renames || []).concat([[old, nn]]);
        f.name = nn;
      }
      delete f.newName;
    });
    if (S.quarterFieldsNew) {
      const names = S.quarterFieldsNew; delete S.quarterFieldsNew;
      const old = S.quarterFields.map(f => f.name);
      if (old.length === names.length) old.forEach((o, i) => { if (o !== names[i]) S._qrenames = (S._qrenames || []).concat([[o, names[i]]]); });
      S.quarterFields = names.map(n => ({ name: n }));
      (S._qrenames || []).forEach(([o, n]) => S.quarterCols.forEach(c => { if (c.key === 'f:' + o) { c.key = 'f:' + n; if (c.label === o) c.label = n; } }));
      old.filter(n => !names.includes(n)).forEach(n => { S.quarterCols = S.quarterCols.filter(c => c.key !== 'f:' + n); });
      names.filter(n => !old.includes(n)).forEach(n => { S.quarterCols.splice(Math.max(0, S.quarterCols.length - 2), 0, { key: 'f:' + n, label: n, on: true }); });
    }
  }
  function commit() {
    applyFieldRenames();
    (S._renames || []).forEach(([o, n]) => { Object.values(state.weeks).forEach(w => { if (o in w) { w[n] = w[o]; delete w[o]; w.updated = now(); } }); });
    delete S._renames;
    (S._qrenames || []).forEach(([o, n]) => { Object.values(state.quarters).forEach(q => { if (o in q) { q[n] = q[o]; delete q[o]; q.updated = now(); } }); });
    delete S._qrenames;
    const syncChanged = S.sync.url !== state.settings.sync.url || S.sync.key !== state.settings.sync.key;
    S.updated = now();
    state.settings = S; save();
    if (syncChanged) syncInfo = { status: S.sync.url ? 'idle' : 'off', at: 0, msg: '' };
  }
}
function exportBackup() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
  a.download = 'radar-backup-' + C.ymd(C.today()) + '.json'; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000); toast('Backup saved');
}
function menuSheet() {
  const el = openSheet(head('Radar', '<button class="nb" data-close>Close</button>') +
    '<div class="grp"><button class="row" data-m="prompt">' + ic('spark', 's') + '<div class="main">Find dates<div class="meta">Copy a prompt for Claude, then import the reply</div></div></button>' +
    '<button class="row" data-m="tocheck">' + ic('search', 's') + '<div class="main">To check</div><span class="rt">' + dueChecks().length + '</span></button>' +
    '<button class="row" data-m="settings">' + ic('gear', 's') + '<div class="main">Settings</div></button>' +
    '<button class="row" data-m="sync">' + ic('sync', 's') + '<div class="main">Sync now<div class="meta">' + esc(state.settings.sync.url ? (syncInfo.status === 'ok' ? 'Synced' : syncInfo.status === 'err' ? syncInfo.msg : 'Ready') : 'Not set up · data stays on this device') + '</div></div></button></div>');
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-close')) return closeSheet();
    const m = b.dataset.m; if (!m) return;
    closeSheet();
    if (m === 'prompt') promptSheet();
    if (m === 'paste') pasteSheet();
    if (m === 'settings') settingsSheet();
    if (m === 'tocheck') { ui.view = 'list'; ui.filter = 'check'; render(); }
    if (m === 'sync') syncNow(true);
  });
}

/* ---------- copy & toast ---------- */
async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast('Copied'); }
  catch (e) {
    const t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select();
    try { document.execCommand('copy'); toast('Copied'); } catch (x) { toast('Copy failed'); } t.remove();
  }
}
let toastT;
function toast(msg, action, fn) {
  const t = $('#toast');
  t.innerHTML = '<span>' + esc(msg) + '</span>' + (action ? '<button>' + esc(action) + '</button>' : '');
  t.classList.add('on');
  if (action) t.querySelector('button').onclick = () => { t.classList.remove('on'); fn(); };
  t.classList.remove('out');
  clearTimeout(toastT); toastT = setTimeout(() => { t.classList.add('out'); setTimeout(() => t.classList.remove('on', 'out'), 180); }, action ? 5000 : 1800);
}

/* ---------- sync ---------- */
let syncTimer, syncing = false;
function scheduleSync() { if (!state.settings.sync.url) return; clearTimeout(syncTimer); syncTimer = setTimeout(() => syncNow(false), 1500); }
function merge(local, remote) {
  const out = JSON.parse(JSON.stringify(local));
  const byId = {}; out.items.forEach(i => byId[i.id] = i);
  (remote.items || []).forEach(r => { const l = byId[r.id]; if (!l) out.items.push(r); else if ((r.updated || 0) > (l.updated || 0)) Object.assign(l, r); });
  ['weeks', 'quarters'].forEach(k => Object.entries(remote[k] || {}).forEach(([key, r]) => { const l = out[k][key]; if (!l || (r.updated || 0) > (l.updated || 0)) out[k][key] = r; }));
  if (remote.settings && (remote.settings.updated || 0) > (out.settings.updated || 0)) {
    const keepSync = out.settings.sync; out.settings = Object.assign(DEFAULT_SETTINGS(), remote.settings); out.settings.sync = keepSync;
  }
  return normalize(out);
}
async function syncNow(manual) {
  const { url, key } = state.settings.sync;
  if (!url) { if (manual) toast('Add your Script URL in Settings first'); return; }
  if (syncing) return; syncing = true;
  syncInfo.status = 'busy'; renderChrome();
  try {
    const r = await fetch(url + (url.includes('?') ? '&' : '?') + 'key=' + encodeURIComponent(key), { method: 'GET', redirect: 'follow' });
    const j = await r.json();
    if (!j.ok) throw new Error(j.error || 'Sync refused');
    let merged;
    if (j.data && j.data.items && !state.touched) {
      // untouched device (sample data only): take the Sheet as-is instead of merging samples in
      const keepSync = state.settings.sync;
      merged = normalize(JSON.parse(JSON.stringify(j.data))); merged.settings.sync = keepSync; merged.touched = true;
    } else merged = j.data && j.data.items ? merge(state, j.data) : state;
    merged.touched = true;
    const forSheet = JSON.parse(JSON.stringify(merged)); forSheet.settings.sync = { url: '', key: '' };
    const p = await fetch(url, { method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ key, data: forSheet }) });
    const pj = await p.json();
    if (!pj.ok) throw new Error(pj.error || 'Save refused');
    state = merged; save(true);
    syncInfo = { status: 'ok', at: now(), msg: '' };
    if (manual) toast('Synced');
    if (!sheetStack.length) render(); else renderChrome();
  } catch (e) {
    syncInfo = { status: 'err', at: syncInfo.at, msg: navigator.onLine === false ? 'Offline · will sync later' : (e.message && e.message !== 'Failed to fetch' ? e.message : 'Could not reach your Sheet') };
    if (manual) toast(syncInfo.msg);
    renderChrome();
  } finally { syncing = false; }
}

/* ---------- events ---------- */
document.addEventListener('click', e => {
  if (e.target.closest('.sheet')) return;
  const b = e.target.closest('button,[data-week],[data-editq]');
  if (!b) return;
  const d = b.dataset;
  if (d.go) { ui.view = d.go; if (d.go === 'list' && ui.filter === 'check') ui.filter = 'all'; window.scrollTo(0, 0); render(); return; }
  if (d.goq) { ui.q = +d.goq; ui.view = 'quarter'; window.scrollTo(0, 0); render(); return; }
  if (d.filter) { ui.filter = d.filter; render(); return; }
  if (d.mitem != null) {
    const bar = $('#mchips'), left = bar ? bar.scrollLeft : null, v = d.mitem, m = ui.mapItems || 'all';
    if (v === 'all' || v === 'none') ui.mapItems = v;
    else { let arr = Array.isArray(m) ? m.slice() : []; arr = arr.includes(v) ? arr.filter(x => x !== v) : arr.concat(v); ui.mapItems = arr.length ? arr : 'all'; }
    render(); keepChipInView(left, 'mchips'); return;
  }
  if (d.tag != null && b.classList.contains('chip')) { const bar = $('#chips'), left = bar ? bar.scrollLeft : null; ui.tag = ui.tag === d.tag ? '' : d.tag; render(); keepChipInView(left); return; }
  if (b.hasAttribute('data-cleartag')) { const bar = $('#chips'), left = bar ? bar.scrollLeft : null; ui.tag = ''; render(); keepChipInView(left); return; }
  if (d.edit) { editItem(d.edit, +d.y || null); return; }
  if (d.week) { editWeek(d.week); return; }
  if (d.editq) { editQuarter(d.editq); return; }
  const a = d.act;
  if (!a) return;
  if (a === 'new') editItem(null);
  if (a === 'py') { ui.year--; navDir = 'prev'; render(); }
  if (a === 'ny') { ui.year++; navDir = 'next'; render(); }
  if (a === 'pq') { if (--ui.q < 1) { ui.q = 4; ui.year--; } navDir = 'prev'; render(); }
  if (a === 'nq') { if (++ui.q > 4) { ui.q = 1; ui.year++; } navDir = 'next'; render(); }
  if (a === 'tq') { const c = C.quarterOf(C.today(), mode()); navDir = (c.year * 4 + c.q) > (ui.year * 4 + ui.q) ? 'next' : 'prev'; ui.year = c.year; ui.q = c.q; render(); }
  if (a === 'ty') { const y = C.today().getUTCFullYear(); navDir = y > ui.year ? 'next' : 'prev'; ui.year = y; render(); }
  if (a === 'copyweek') copy(C.weekMarkdown(state, ui.year, ui.q, mapOpts()));
  if (a === 'copyweektext') copy(C.weekText(state, ui.year, ui.q, mapOpts()));
  if (a === 'copyyear') copy(C.quarterMarkdown(state, ui.year, mapOpts()));
  if (a === 'settings') settingsSheet();
  if (a === 'prompt') promptSheet();
  if (a === 'paste') pasteSheet();
  if (a === 'menu') menuSheet();
  if (a === 'tocheck') { ui.view = 'list'; ui.filter = 'check'; render(); }
});
document.addEventListener('keydown', e => {
  const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement && document.activeElement.tagName);
  if (e.key === 'Escape' && sheetStack.length) { closeSheet(); return; }
  if ((e.key === 'Enter' || e.key === ' ') && !typing && document.activeElement && document.activeElement.matches('tr[data-week],tr[data-editq]')) { e.preventDefault(); document.activeElement.click(); return; }
  if (typing || sheetStack.length || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'n' || e.key === 'N') { e.preventDefault(); editItem(null); }
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    const nx = e.key === 'ArrowRight';
    if (ui.view === 'quarter') document.querySelector('[data-act=' + (nx ? 'nq' : 'pq') + ']').click();
    else if (ui.filter !== 'upcoming' && ui.filter !== 'check') document.querySelector('[data-act=' + (nx ? 'ny' : 'py') + ']').click();
  }
  if (e.key === '/') { e.preventDefault(); if (ui.view !== 'list') { ui.view = 'list'; render(); } const q = $('#q'); if (q) q.focus(); }
});
document.addEventListener('input', e => { if (e.target.id === 'q') { ui.search = e.target.value; renderListBody(); } });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { render(); syncNow(false); } });
window.addEventListener('online', () => syncNow(false));
setInterval(() => { if (document.visibilityState === 'visible') syncNow(false); }, 5 * 60 * 1000);

render();
if (!localStorage.getItem(LS)) save(true);
syncNow(false);
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {});
window.__radar = { get state() { return state; }, ui, C };
})();
