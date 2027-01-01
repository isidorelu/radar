/* Radar core: dates, weeks, quarters, parsing, maps. No UI. */
(function (root) {
  'use strict';
  const MON = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
  const MONL = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const MONS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const DOW = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const DOWK = ['sun','mon','tue','wed','thu','fri','sat'];
  const DAY = 864e5;
  const LNY = {2024:'02-10',2025:'01-29',2026:'02-17',2027:'02-06',2028:'01-26',2029:'02-13',2030:'02-03',2031:'01-23',2032:'02-11',2033:'01-31',2034:'02-19',2035:'02-08',2036:'01-28',2037:'02-15',2038:'02-04',2039:'01-24',2040:'02-12',2041:'02-01',2042:'01-22',2043:'02-10',2044:'01-30',2045:'02-17'};

  const D = (y, m, d) => new Date(Date.UTC(y, m, d));
  const add = (dt, n) => new Date(dt.getTime() + n * DAY);
  const pad = n => String(n).padStart(2, '0');
  const ymd = dt => dt.toISOString().slice(0, 10);
  const fromYmd = s => { const [y, m, d] = s.split('-').map(Number); return D(y, m - 1, d); };
  const dim = (y, m) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const today = () => { const n = new Date(); return D(n.getFullYear(), n.getMonth(), n.getDate()); };
  const mondayOf = dt => add(dt, -((dt.getUTCDay() + 6) % 7));

  function isoWeek(dt) {
    const th = add(mondayOf(dt), 3);
    const y = th.getUTCFullYear();
    const firstTh = add(mondayOf(D(y, 0, 4)), 3);
    return { year: y, week: 1 + Math.round((th - firstTh) / (7 * DAY)) };
  }
  const isoMonday = (y, w) => add(mondayOf(D(y, 0, 4)), (w - 1) * 7);
  const weeksInIsoYear = y => isoWeek(D(y, 11, 28)).week;
  const weekKey = mon => { const i = isoWeek(mon); return i.year + '-W' + pad(i.week); };

  /* Quarters. mode 'iso13': 13 ISO weeks each, W53 joins Q4 as W14. mode 'calendar': weeks whose Thursday falls in the quarter's months. */
  function quarterWeeks(year, q, mode) {
    const out = [];
    if (mode === 'calendar') {
      let mon = mondayOf(D(year, (q - 1) * 3, 1));
      for (let i = 0; i < 16; i++, mon = add(mon, 7)) {
        const th = add(mon, 3);
        if (th.getUTCFullYear() === year && Math.floor(th.getUTCMonth() / 3) + 1 === q) out.push(mon);
        else if (out.length) break;
      }
    } else {
      const n = weeksInIsoYear(year), s = (q - 1) * 13 + 1, e = q === 4 ? n : q * 13;
      for (let w = s; w <= e; w++) out.push(isoMonday(year, w));
    }
    return out.map((mon, i) => ({ mon, qw: i + 1, key: weekKey(mon), iso: isoWeek(mon) }));
  }
  function quarterOf(dt, mode) {
    if (mode === 'calendar') {
      const th = add(mondayOf(dt), 3), y = th.getUTCFullYear(), q = Math.floor(th.getUTCMonth() / 3) + 1;
      const wk = quarterWeeks(y, q, mode).find(w => +w.mon === +mondayOf(dt));
      return { year: y, q, w: wk ? wk.qw : 1 };
    }
    const i = isoWeek(dt), q = Math.min(4, Math.ceil(i.week / 13));
    return { year: i.year, q, w: i.week - (q - 1) * 13 };
  }
  function quarterRange(year, q, mode) {
    const w = quarterWeeks(year, q, mode);
    return { start: w[0].mon, end: add(w[w.length - 1].mon, 6), weeks: w };
  }

  function easter(y) {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1;
    return D(y, mo - 1, da);
  }
  function mIdx(s) {
    if (!s) return -1;
    const t = s.toLowerCase().replace(/\.$/, '');
    if (t === 'sept') return 8;
    const i = MON.indexOf(t.slice(0, 3));
    if (i < 0) return -1;
    return MONL[i].toLowerCase().startsWith(t) ? i : -1;
  }
  const ORD = { '1st': 1, first: 1, '2nd': 2, second: 2, '3rd': 3, third: 3, '4th': 4, fourth: 4, '5th': 5, fifth: 5, last: -1 };
  function nthWeekday(y, m, dow, n) {
    if (n === -1) { let d = D(y, m, dim(y, m)); while (d.getUTCDay() !== dow) d = add(d, -1); return d; }
    let d = D(y, m, 1); while (d.getUTCDay() !== dow) d = add(d, 1);
    d = add(d, (n - 1) * 7); return d.getUTCMonth() === m ? d : null;
  }
  const dowIdx = s => DOWK.indexOf(String(s).slice(0, 3).toLowerCase());

  /* Single date token -> Date or null. ctx = {y, m} for bare day numbers. */
  function dateTok(t, Y, ctx) {
    let m;
    t = t.trim().replace(/,/g, '');
    if ((m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))) return ok(+m[1], +m[2] - 1, +m[3]);
    if ((m = t.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2}|\d{4}))?$/))) return ok(m[3] ? yy(m[3]) : Y, +m[1] - 1, +m[2]);
    if ((m = t.match(/^([a-z]+)\.?\s+(\d{1,2})(?:st|nd|rd|th)?$/i)) && mIdx(m[1]) >= 0) return ok(Y, mIdx(m[1]), +m[2]);
    if ((m = t.match(/^(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]+)\.?$/i)) && mIdx(m[2]) >= 0) return ok(Y, mIdx(m[2]), +m[1]);
    if (ctx && (m = t.match(/^(\d{1,2})(?:st|nd|rd|th)?$/))) return ok(ctx.y, ctx.m, +m[1]);
    return null;
    function yy(s) { return s.length === 2 ? 2000 + +s : +s; }
    function ok(y, mo, d) { if (mo < 0 || mo > 11 || d < 1 || d > dim(y, mo)) return null; return D(y, mo, d); }
  }

  /* Parse a When string for a given year.
     Returns {kind, start, end, approx, explicitYear, text} or {error}. kind: exact | range | window | month | week | rule */
  function parseWhen(input, year, mode) {
    if (input == null) return null;
    let s = String(input).trim().replace(/[–—]/g, '-').replace(/\s+/g, ' ');
    if (!s) return null;
    let approx = false;
    if (s[0] === '~') { approx = true; s = s.slice(1).trim(); }
    s = s.replace(/\b(mon|tue|tues|wed|thu|thur|thurs|fri|sat|sun)(day)?\.?,?\s+(?=\d|[a-z]+\.?\s+\d)/gi, '');
    let ey = null, m;
    if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:\s*(?:-|to)\s*(\d{4})-(\d{1,2})-(\d{1,2}))?$/))) {
      const a = dateTok(m[1] + '-' + m[2] + '-' + m[3]); if (!a) return { error: 'Not a real date' };
      const b = m[4] ? dateTok(m[4] + '-' + m[5] + '-' + m[6]) : a; if (!b) return { error: 'Not a real date' };
      return res(+b === +a ? 'exact' : 'range', a, b, approx, a.getUTCFullYear());
    }
    if ((m = s.match(/^(\d{4})\s+(?=q\d)/i))) { ey = +m[1]; s = s.slice(m[0].length); }
    else if ((m = s.match(/(?:^|[\s,])(\d{4})$/)) && !/^\d{4}$/.test(s)) { ey = +m[1]; s = s.slice(0, s.length - m[0].length).trim().replace(/,$/, ''); }
    else if ((m = s.match(/\/(\d{4}|\d{2})$/)) && /^\d{1,2}\/\d{1,2}(\s*-\s*\d{1,2}\/\d{1,2})?\/(\d{4}|\d{2})$/.test(s)) {
      ey = m[1].length === 2 ? 2000 + +m[1] : +m[1]; s = s.slice(0, s.length - m[0].length);
    }
    const Y = ey || year;
    const lc = s.toLowerCase();

    // weeks: Q1 W2, Q1 W4-W9, W12 (ISO week)
    if ((m = lc.match(/^(?:q([1-4])\s*)?w(\d{1,2})(?:\s*-\s*w?(\d{1,2}))?$/))) {
      let a, b;
      if (m[1]) {
        const wk = quarterWeeks(Y, +m[1], mode);
        const w1 = wk[+m[2] - 1], w2 = wk[(m[3] ? +m[3] : +m[2]) - 1];
        if (!w1 || !w2) return { error: 'That week is not in Q' + m[1] };
        a = w1.mon; b = add(w2.mon, 6);
      } else {
        const n = weeksInIsoYear(Y), x = +m[2], y2 = m[3] ? +m[3] : x;
        if (x < 1 || y2 > n || y2 < x) return { error: 'ISO weeks run 1–' + n };
        a = isoMonday(Y, x); b = add(isoMonday(Y, y2), 6);
      }
      return res('week', a, b, approx, ey);
    }
    // named rules
    if (/^easter( sunday)?$/.test(lc)) return res('rule', easter(Y), easter(Y), approx, ey);
    if (lc === 'good friday') { const e = add(easter(Y), -2); return res('rule', e, e, approx, ey); }
    if (/^(lunar|chinese) new year('?s)?( day)?$/.test(lc)) {
      const v = LNY[Y]; if (!v) return { error: 'Lunar New Year is known for 2024–2045' };
      const d = D(Y, +v.slice(0, 2) - 1, +v.slice(3)); return res('rule', d, d, approx, ey);
    }
    if (/^(lunar|chinese) new year('?s)? eve$/.test(lc)) {
      const v = LNY[Y]; if (!v) return { error: 'Lunar New Year is known for 2024–2045' };
      const d = add(D(Y, +v.slice(0, 2) - 1, +v.slice(3)), -1); return res('rule', d, d, approx, ey);
    }
    // nth weekday rules: 1st Mon May, last Mon of May
    if ((m = lc.match(/^(1st|2nd|3rd|4th|5th|first|second|third|fourth|fifth|last)\s+([a-z]+)\.?\s+(?:of\s+|in\s+)?([a-z]+)\.?$/))) {
      const n = ORD[m[1]], dw = dowIdx(m[2]), mo = mIdx(m[3]);
      if (dw < 0 || mo < 0) return { error: 'Try a rule like “1st Mon May”' };
      const d = nthWeekday(Y, mo, dw, n); if (!d) return { error: 'No ' + m[1] + ' ' + DOW[dw] + ' in ' + MONS[mo] + ' ' + Y };
      return res('rule', d, d, approx, ey);
    }
    // windows: early/mid/late Mar
    if ((m = lc.match(/^(early|mid|late)[\s-]+([a-z]+)\.?$/)) && mIdx(m[2]) >= 0) {
      const mo = mIdx(m[2]), seg = { early: [1, 10], mid: [11, 20], late: [21, dim(Y, mo)] }[m[1]];
      return Object.assign(res('window', D(Y, mo, seg[0]), D(Y, mo, seg[1]), true, ey), { part: m[1], month: mo });
    }
    // months: Aug, May-Jun
    if ((m = lc.match(/^([a-z]+)\.?(?:\s*-\s*([a-z]+)\.?)?$/)) && mIdx(m[1]) >= 0 && (!m[2] || mIdx(m[2]) >= 0)) {
      const a = mIdx(m[1]), b = m[2] ? mIdx(m[2]) : a;
      const yb = b < a ? Y + 1 : Y;
      return res('month', D(Y, a, 1), D(yb, b, dim(yb, b)), true, ey);
    }
    // single date or range
    const one = dateTok(s, Y);
    if (one) return res('exact', one, one, approx, ey);
    const parts = s.split(/\s*(?:-|\bto\b)\s*/i);
    if (parts.length === 2) {
      const a = dateTok(parts[0], Y);
      if (a) {
        let b = dateTok(parts[1], Y, { y: a.getUTCFullYear(), m: a.getUTCMonth() });
        if (b && b < a) b = D(b.getUTCFullYear() + 1, b.getUTCMonth(), b.getUTCDate());
        if (b) return res(+a === +b ? 'exact' : 'range', a, b, approx, ey);
      }
    }
    return { error: 'Not sure what date that is. Tap ? for formats.' };

    function res(kind, start, end, apx, explicitYear) {
      return { kind, start, end, approx: !!apx || kind === 'window' || kind === 'month', explicitYear: explicitYear || null };
    }
  }

  /* Occurrences of an item that overlap [from, to]. */
  function occurrences(item, from, to, mode) {
    const out = [];
    const tryYear = y => {
      let p = null, resolved = false;
      if (item.yearly && item.resolved && item.resolved[y]) { p = parseWhen(item.resolved[y], y, mode); resolved = !!(p && !p.error); }
      if (!resolved) p = parseWhen(item.when, y, mode);
      if (!p || p.error) return;
      if (p.end < from || p.start > to) return;
      out.push(Object.assign({ item, year: y, resolved }, p));
    };
    const probe = parseWhen(item.when, item.year || from.getUTCFullYear(), mode);
    if (!probe || probe.error) return out;
    if (probe.explicitYear || !item.yearly) {
      const y = probe.explicitYear || item.year || from.getUTCFullYear();
      tryYear(y);
    } else {
      for (let y = from.getUTCFullYear() - 1; y <= to.getUTCFullYear(); y++) tryYear(y);
    }
    return out;
  }
  function allOccurrences(items, from, to, mode) {
    let out = [];
    items.forEach(it => { if (!it.deleted) out = out.concat(occurrences(it, from, to, mode)); });
    return out.sort((a, b) => a.start - b.start || a.item.name.localeCompare(b.item.name));
  }

  /* Formatting */
  const md = dt => (dt.getUTCMonth() + 1) + '/' + dt.getUTCDate();
  const dmd = dt => DOW[dt.getUTCDay()] + ' ' + md(dt);
  function label(o, opts) {
    opts = opts || {};
    const yr = opts.withYear ? ' ' + o.start.getUTCFullYear() : '';
    switch (o.kind) {
      case 'window': return '~' + o.part + (o.part === 'mid' ? '-' : ' ') + MONS[o.start.getUTCMonth()] + yr;
      case 'month': return '~' + MONS[o.start.getUTCMonth()] + (+o.start !== +D(o.end.getUTCFullYear(), o.end.getUTCMonth(), 1) && o.end.getUTCMonth() !== o.start.getUTCMonth() ? '–' + MONS[o.end.getUTCMonth()] : '') + yr;
      case 'week': return (+o.start === +add(o.end, -6) ? 'week of ' : '') + md(o.start) + (+o.start === +add(o.end, -6) ? '' : '–' + md(o.end)) + yr;
      default:
        if (+o.start === +o.end) return (o.approx ? '~' : '') + (opts.short ? md(o.start) : dmd(o.start)) + yr;
        return (o.approx ? '~' : '') + md(o.start) + '–' + md(o.end) + yr;
    }
  }
  function describe(p) {
    if (!p) return '';
    if (p.error) return p.error;
    const y = p.start.getUTCFullYear();
    const full = dt => DOW[dt.getUTCDay()] + ', ' + MONS[dt.getUTCMonth()] + ' ' + dt.getUTCDate() + ', ' + dt.getUTCFullYear();
    switch (p.kind) {
      case 'window': return 'Approximate · ' + p.part + ' ' + MONL[p.start.getUTCMonth()] + ' ' + y;
      case 'month': return 'Approximate · ' + MONL[p.start.getUTCMonth()] + (p.end.getUTCMonth() !== p.start.getUTCMonth() ? ' – ' + MONL[p.end.getUTCMonth()] : '') + ' ' + y;
      case 'week': return 'Week of ' + full(p.start) + (+p.start === +add(p.end, -6) ? '' : ' → ' + full(p.end));
      default: return (p.approx ? 'About ' : '') + (+p.start === +p.end ? full(p.start) : full(p.start) + ' → ' + full(p.end));
    }
  }

  /* Check-in: when is this item due to be checked for a given occurrence? */
  function checkDate(item, occ) {
    if (!item.check || !occ || !occ.approx || occ.resolved) return null;
    const p = parseWhen(item.check, occ.start.getUTCFullYear());
    if (!p || p.error) return null;
    let d = p.start;
    if (d > occ.start) d = D(d.getUTCFullYear() - 1, d.getUTCMonth(), d.getUTCDate());
    return d;
  }

  /* Map building. ctx = {state, year, q, today} */
  function esc(s) { return String(s == null ? '' : s).replace(/\|/g, '\\|').replace(/\n/g, '<br>'); }
  // highlight each line of a cell separately so ==…== never spans a <br>
  const mark = (v, m) => v.split('<br>').map((p, i) => p ? '==' + (i ? '' : m) + p + '==' : p).join('<br>');
  // One rule for both Maps: note, then each item, all joined by the Separator.
  // A note that ends with a line break starts the items on a new line instead.
  const normSep = v => { const t = String(v == null ? '' : v).trim(); return t ? ' ' + t + ' ' : ' • '; };
  function joinParts(note, list, sepSetting) {
    const sep = normSep(sepSetting);
    note = String(note || '').replace(/^\s+/, '').replace(/[ \t]+$/gm, '');
    if (!note) return { note: '', glue: '', items: list, sep };
    if (!list.length) return { note: note.replace(/\n+$/, ''), glue: '', items: [], sep };
    return { note, glue: /\n$/.test(note) ? '' : sep, items: list, sep };
  }
  function joinNotes(note, list, sepSetting) {
    const sep = normSep(sepSetting), items = list.join(sep);
    note = String(note || '').replace(/^\s+/, '').replace(/[ \t]+$/gm, '');
    if (!note) return items;
    if (!items) return note.replace(/\n+$/, '');
    return /\n$/.test(note) ? note + items : note + sep + items;
  }
  const sepOf = v => v === 'br' ? '\n' : (v || ' • ');
  function itemName(it) { return it.name + (it.note ? ' (' + it.note + ')' : ''); }
  function anchor(o) {
    if (o.kind === 'window') return D(o.start.getUTCFullYear(), o.start.getUTCMonth(), { early: 5, mid: 15, late: 25 }[o.part]);
    if (o.kind === 'month') return D(o.start.getUTCFullYear(), o.start.getUTCMonth(), 15);
    return o.start;
  }

  function weekRows(state, year, q, opts) {
    const keep = (opts && opts.filter) || (() => true);
    const S = state.settings, mode = S.quarters;
    const r = quarterRange(year, q, mode);
    const occ = allOccurrences(state.items.filter(keep), r.start, r.end, mode);
    const t = today(), curMon = mondayOf(t);
    const rows = r.weeks.map(w => ({ w, auto: [], data: (state.weeks[w.key] || {}) }));
    const extra = [];
    const rowFor = dt => rows.find(x => dt >= x.w.mon && dt <= add(x.w.mon, 6));
    occ.forEach(o => {
      const nm = itemName(o.item);
      const push = (row, t, s, d) => row.auto.push({ t, s, d });
      if (o.kind === 'month') { const an = anchor(o); if (an >= r.start && an <= r.end) extra.push(nm + ' (' + label(o) + ')'); return; }
      if (o.kind === 'window') {
        const row = rowFor(anchor(o));
        if (row) push(row, o.start, '~' + nm, '~' + nm + ' (' + o.part + ' ' + MONS[o.start.getUTCMonth()] + ')');
        return;
      }
      const a = rowFor(o.start), b = rowFor(o.end);
      const pre = o.approx ? '~' : '';
      if (o.kind === 'week') {
        if (a && b && a === b) push(a, o.start, pre + nm, pre + nm);
        else { if (a) push(a, o.start, pre + nm + ' begins', pre + nm + ' begins'); if (b) push(b, o.end, pre + nm + ' ends', pre + nm + ' ends'); }
        return;
      }
      if (+o.start === +o.end) { if (a) push(a, o.start, pre + nm, pre + nm + ' ' + dmd(o.start)); return; }
      if (a && a === b) push(a, o.start, pre + nm, pre + nm + ' ' + dmd(o.start) + '–' + dmd(o.end));
      else { if (a) push(a, o.start, pre + nm + ' begins', pre + nm + ' begins ' + dmd(o.start)); if (b) push(b, o.end, pre + nm + ' ends', pre + nm + ' ends ' + dmd(o.end)); }
    });
    rows.forEach(x => {
      x.auto.sort((p, q2) => p.t - q2.t);
      x.status = +x.w.mon === +curMon ? 'current' : (x.w.mon < curMon ? 'past' : 'future');
      x.label = (mode === 'iso13' && x.w.iso.year !== year) ? 'W' + x.w.qw : 'W' + x.w.qw;
      x.iso = 'W' + pad(x.w.iso.week);
      x.dates = md(x.w.mon) + '–' + md(add(x.w.mon, 6));
      x.items = x.auto.map(a => a.s); x.noteRaw = x.data.note || '';
      x.notes = joinNotes(x.data.note, x.items, S.sep);
    });
    return { rows, extra, range: r };
  }

  function cell(col, x, S) {
    if (col.key === 'week') return x.label;
    if (col.key === 'iso') return x.iso;
    if (col.key === 'dates') return x.dates;
    if (col.key === 'notes') return x.notes;
    if (col.key.startsWith('f:')) return x.data[col.key.slice(2)] || '';
    return '';
  }
  function weekMarkdown(state, year, q, opts) {
    opts = opts || {};
    const S = state.settings, cols = S.weekCols.filter(c => c.on);
    const wr = weekRows(state, year, q, opts);
    const head = '| ' + cols.map(c => esc(c.label)).join(' | ') + ' |';
    const sep = '| ' + cols.map(() => '---').join(' | ') + ' |';
    const lines = wr.rows.map(x => '| ' + cols.map(c => {
      let v = esc(cell(c, x, S));
      if (c.key === 'week' && S.boldWeek && v) v = '**' + v + '**';
      if (!opts.plain && S.markers.on && v && x.status !== 'future') v = mark(v, x.status === 'current' ? S.markers.current : S.markers.past);
      return v;
    }).join(' | ') + ' |');
    let out = [head, sep].concat(lines).join('\n');
    if (wr.extra.length) out += '\n\n*Also this quarter, date TBC:* ' + wr.extra.map(esc).join(' • ');
    return out;
  }
  function weekText(state, year, q, opts) {
    const S = state.settings, cols = S.weekCols.filter(c => c.on && c.key !== 'iso');
    const wr = weekRows(state, year, q, opts);
    let out = year + ' · Q' + q + '\n';
    wr.rows.forEach(x => { out += cols.map(c => String(cell(c, x, S)).replace(/\n/g, ' · ')).filter(Boolean).join(' · ') + (x.status === 'current' ? '  ← now' : '') + '\n'; });
    if (wr.extra.length) out += 'Also: ' + wr.extra.join(' • ') + '\n';
    return out;
  }

  function quarterRows(state, year, opts) {
    const keep = (opts && opts.filter) || (() => true);
    const S = state.settings, mode = S.quarters, t = today();
    return [1, 2, 3, 4].map(q => {
      const r = quarterRange(year, q, mode);
      const key = year + '-Q' + q, data = state.quarters[key] || {};
      const occ = allOccurrences(state.items.filter(i => i.star && keep(i)), r.start, r.end, mode)
        .filter(o => { const an = anchor(o); return an >= r.start && an <= r.end; });
      const auto = occ.map(o => itemName(o.item));

      const endY = r.end.getUTCFullYear();
      return {
        q, key, data, r,
        label: 'Q' + q,
        dates: md(r.start) + '–' + md(r.end) + (endY !== r.start.getUTCFullYear() ? '/' + String(endY).slice(2) : ''),
        notes: joinNotes(data.note, auto, S.sep), items: auto, noteRaw: data.note || '',
        page: (S.pagePattern || '').replace('{year}', year).replace('{q}', q),
        status: t > r.end ? 'past' : (t >= r.start ? 'current' : 'future')
      };
    });
  }
  function qcell(col, x) {
    if (col.key === 'quarter') return x.label;
    if (col.key === 'dates') return x.dates;
    if (col.key === 'notes') return x.notes;
    if (col.key === 'page') return x.page;
    if (col.key.startsWith('f:')) return x.data[col.key.slice(2)] || '';
    return '';
  }
  function quarterMarkdown(state, year, opts) {
    opts = opts || {};
    const S = state.settings, cols = S.quarterCols.filter(c => c.on);
    const rows = quarterRows(state, year, opts);
    const head = '| ' + cols.map(c => esc(c.label)).join(' | ') + ' |';
    const sep = '| ' + cols.map(() => '---').join(' | ') + ' |';
    return [head, sep].concat(rows.map(x => '| ' + cols.map(c => {
      let v = esc(qcell(c, x));
      if (c.key === 'page') v = x.page;
      if (!opts.plain && S.markers.on && v && x.status !== 'future' && c.key !== 'page') v = mark(v, x.status === 'current' ? S.markers.current : S.markers.past);
      return v;
    }).join(' | ') + ' |')).join('\n');
  }

  const api = { joinParts: (note, list, sep) => joinParts(note, list, sep), MONS, MONL, DOW, D, add, ymd, fromYmd, dim, today, mondayOf, isoWeek, isoMonday, weekKey, weeksInIsoYear, quarterWeeks, quarterOf, quarterRange, easter, parseWhen, occurrences, allOccurrences, label, describe, checkDate, weekRows, weekMarkdown, weekText, quarterRows, quarterMarkdown, md, dmd, cell, qcell, mIdx };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.RadarCore = api;
})(this);
