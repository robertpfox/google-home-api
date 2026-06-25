const Database = require('better-sqlite3');
const path = require('path');
const dbPath = path.join(process.env.APPDATA, 'Cursor/User/globalStorage/state.vscdb');
const db = new Database(dbPath, { readonly: true });
const target = '41152604-aaab-446d-bb79-8b90cdff5123';
const rows = db.prepare('SELECT key, value FROM ItemTable').all();
for (const r of rows) {
  const s = r.value.toString('utf8');
  if (s.includes(target) || (s.includes('isPinned') && s.includes('localAgent'))) {
    console.log('KEY:', r.key);
    if (s.length < 3000) console.log(s);
    else {
      const i = s.indexOf(target);
      console.log(s.slice(Math.max(0, i - 300), i + 500));
    }
    console.log('---\n');
  }
}
db.close();
