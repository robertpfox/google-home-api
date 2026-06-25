const Database = require('better-sqlite3');
const path = require('path');
const dbPath = path.join(process.env.APPDATA, 'Cursor/User/globalStorage/state.vscdb');
const db = new Database(dbPath, { readonly: true });
const rows = db.prepare(
  "SELECT key FROM ItemTable WHERE key LIKE '%pin%' OR key LIKE '%localAgent%' OR key LIKE '%glass%'"
).all();
for (const r of rows) {
  const row = db.prepare('SELECT value FROM ItemTable WHERE key = ?').get(r.key);
  const s = row.value.toString('utf8');
  if (s.length < 5000) {
    console.log('===', r.key, '===');
    console.log(s);
  } else {
    console.log('===', r.key, `(${s.length} bytes) ===`);
    // check for pinned field
    if (s.includes('pinned') || s.includes('Pinned')) {
      const idx = s.indexOf('pinned');
      console.log(s.slice(Math.max(0, idx - 200), idx + 400));
    }
  }
  console.log('');
}
db.close();
