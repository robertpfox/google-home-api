const Database = require('better-sqlite3');
const path = require('path');
const dbPath = path.join(process.env.APPDATA, 'Cursor/User/globalStorage/state.vscdb');
const db = new Database(dbPath, { readonly: true });
for (const key of ['cursor/glassSidebarSettings', 'projectPreference.computeTargets']) {
  const row = db.prepare('SELECT value FROM ItemTable WHERE key = ?').get(key);
  console.log('===', key, '===');
  console.log(row.value.toString('utf8'));
  console.log('');
}
// applicationUser blob
const row = db.prepare('SELECT value FROM ItemTable WHERE key = ?').get('src.vs.platform.reactivestorage.browser.reactiveStorageServiceImpl.persistentStorage.applicationUser');
const data = JSON.parse(row.value.toString('utf8'));
function walk(obj, path = '', depth = 0) {
  if (!obj || typeof obj !== 'object' || depth > 5) return;
  for (const [k, v] of Object.entries(obj)) {
    const p = path ? `${path}.${k}` : k;
    if (/pin/i.test(k)) console.log(p, '=', typeof v === 'object' ? JSON.stringify(v).slice(0, 500) : v);
    if (typeof v === 'object' && v !== null) walk(v, p, depth + 1);
  }
}
console.log('=== applicationUser pin keys ===');
walk(data);
db.close();
