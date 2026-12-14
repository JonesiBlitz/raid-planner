/**
 * Raid Planner – Google Apps Script backend.
 *
 * Paste this whole file into Extensions > Apps Script of a Google Sheet,
 * change ADMIN_KEY below, then Deploy > New deployment > Web app
 * (Execute as: Me, Who has access: Anyone). See SETUP.md.
 *
 * Every group gets its own tab in the spreadsheet.
 */

// Pick your own secret. Anyone who knows it can see and delete answers.
const ADMIN_KEY = 'CHANGE-ME';

const MAX_ENTRIES_PER_GROUP = 100;
const VERSION = 1;

const COLS = ['Token', 'Name', 'Account', 'Time zone', 'Updated', 'Experience',
  'Roles', 'Wings', 'Kill proof', 'Notes', 'Hours / week', 'Availability (their time)', 'Data'];
const EXP_LEVELS = ['New to raids', 'A few clears', 'Regular raider', 'Veteran / leads runs'];

function doGet() {
  return json_({ ok: true, app: 'raid-planner', version: VERSION });
}

function doPost(e) {
  let req;
  try {
    req = JSON.parse(e.postData.contents);
  } catch (err) {
    return json_({ ok: false, error: 'Bad request' });
  }
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    return json_(route_(req || {}));
  } catch (err) {
    return json_({ ok: false, error: String((err && err.message) || err) });
  } finally {
    try { lock.releaseLock(); } catch (e2) { /* not held */ }
  }
}

function route_(req) {
  if (req.action === 'ping') {
    return { ok: true, version: VERSION, keySet: ADMIN_KEY !== 'CHANGE-ME' };
  }
  const group = cleanGroup_(req.group);
  switch (req.action) {
    case 'submit': return submit_(group, req.token, req.entry);
    case 'mine': return mine_(group, req.token);
    case 'checkKey': checkKey_(req.key); return { ok: true };
    case 'list': checkKey_(req.key); return list_(group);
    case 'delete': checkKey_(req.key); return remove_(group, req.token);
    default: return { ok: false, error: 'Unknown action' };
  }
}

/* ---------- actions ---------- */

function submit_(group, token, raw) {
  const entry = cleanEntry_(raw);
  const sh = sheet_(group, true);
  const rows = rows_(sh);
  token = token ? String(token).slice(0, 64) : '';
  let idx = token ? rows.findIndex(function (r) { return r[0] === token; }) : -1;
  if (idx < 0) {
    if (rows.length >= MAX_ENTRIES_PER_GROUP) throw new Error('This group is full.');
    token = Utilities.getUuid();
  }
  entry.updated = new Date().toISOString();
  const row = toRow_(token, entry);
  if (idx >= 0) sh.getRange(idx + 2, 1, 1, row.length).setValues([row]);
  else sh.appendRow(row);
  return { ok: true, token: token, updated: entry.updated };
}

function mine_(group, token) {
  const sh = sheet_(group, false);
  if (!sh || !token) return { ok: true, entry: null };
  const r = rows_(sh).find(function (row) { return row[0] === String(token); });
  return { ok: true, entry: r ? fromRow_(r) : null };
}

function list_(group) {
  const sh = sheet_(group, false);
  if (!sh) return { ok: true, entries: [] };
  return { ok: true, entries: rows_(sh).map(fromRow_).filter(Boolean) };
}

function remove_(group, token) {
  const sh = sheet_(group, false);
  if (!sh || !token) return { ok: true };
  const idx = rows_(sh).findIndex(function (r) { return r[0] === String(token); });
  if (idx >= 0) sh.deleteRow(idx + 2);
  return { ok: true };
}

/* ---------- helpers ---------- */

function checkKey_(key) {
  if (ADMIN_KEY === 'CHANGE-ME') throw new Error('Set ADMIN_KEY in the script and deploy a new version first.');
  if (String(key || '') !== ADMIN_KEY) {
    Utilities.sleep(1500); // slow down guessing
    throw new Error('Wrong admin key.');
  }
}

function cleanGroup_(g) {
  g = String(g || '').trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{0,39}$/.test(g)) throw new Error('Bad group id.');
  return g;
}

function str_(v, max) {
  return String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);
}

function lvl_(v, max) {
  const n = Math.floor(Number(v));
  return n >= 0 && n <= max ? n : 0;
}

function cleanEntry_(e) {
  if (!e || typeof e !== 'object') throw new Error('Missing answers.');
  const name = str_(e.name, 40);
  if (!name) throw new Error('Name is required.');
  const tz = str_(e.tz, 64);
  if (!/^[A-Za-z0-9_\/+\-]+$/.test(tz)) throw new Error('Bad time zone.');

  const roles = {};
  if (e.roles && typeof e.roles === 'object') {
    Object.keys(e.roles).slice(0, 30).forEach(function (k) {
      if (/^[a-z0-9_]{1,20}$/.test(k)) {
        const v = lvl_(e.roles[k], 3);
        if (v) roles[k] = v;
      }
    });
  }
  const wings = Array.isArray(e.wings) ? e.wings.slice(0, 20).map(function (v) { return lvl_(v, 3); }) : [];

  const seen = {};
  const slots = (Array.isArray(e.slots) ? e.slots : []).map(Number).filter(function (n) {
    if (!(n >= 0 && n < 336 && n === Math.floor(n)) || seen[n]) return false;
    seen[n] = true;
    return true;
  }).sort(function (a, b) { return a - b; });

  return {
    name: name,
    account: str_(e.account, 40),
    tz: tz,
    exp: lvl_(e.exp, 3),
    roles: roles,
    wings: wings,
    kp: str_(e.kp, 60),
    notes: str_(e.notes, 500),
    slots: slots,
    rolesText: str_(e.rolesText, 600),
    wingsText: str_(e.wingsText, 400),
    availText: str_(e.availText, 4000)
  };
}

// Stop spreadsheet from treating answers as formulas.
function cell_(s) {
  s = String(s);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function toRow_(token, e) {
  const data = {
    name: e.name, account: e.account, tz: e.tz, exp: e.exp, roles: e.roles, wings: e.wings,
    kp: e.kp, notes: e.notes, slots: e.slots, updated: e.updated
  };
  return [
    token, cell_(e.name), cell_(e.account), e.tz, e.updated, EXP_LEVELS[e.exp],
    cell_(e.rolesText), cell_(e.wingsText), cell_(e.kp), cell_(e.notes),
    e.slots.length / 2, cell_(e.availText), JSON.stringify(data)
  ];
}

function fromRow_(r) {
  try {
    const d = JSON.parse(r[COLS.length - 1]);
    d.token = r[0];
    return d;
  } catch (err) {
    return null;
  }
}

function sheet_(group, create) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(group);
  if (!sh && create) {
    sh = ss.insertSheet(group);
    sh.appendRow(COLS);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, COLS.length).setFontWeight('bold');
    sh.hideColumns(1);
  }
  return sh;
}

function rows_(sh) {
  const n = sh.getLastRow();
  if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, COLS.length).getValues().map(function (r) {
    r[0] = String(r[0]);
    return r;
  });
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
