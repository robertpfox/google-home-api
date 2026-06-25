const Database = require('better-sqlite3');
const path = require('path');
const dbPath = path.join(process.env.APPDATA, 'Cursor/User/globalStorage/state.vscdb');
const db = new Database(dbPath, { readonly: true });
const rows = db.prepare('SELECT key, value FROM ItemTable').all();
for (const r of rows) {
  const s = r.value.toString('utf8');
  if (/pinned/i.test(s) && /agent|project|composer|glass|41152604/i.test(s)) {
    console.log('KEY:', r.key);
    if (s.length < 4000) console.log(s);
    else {
      const re = /.{0,120}pinned.{0,120}/gi;
      let m; let n = 0;
      while ((m = re.exec(s)) && n++ < 5) console.log('...', m[0], '...');
    }
    console.log('---\n');
  }
}
db.close();
