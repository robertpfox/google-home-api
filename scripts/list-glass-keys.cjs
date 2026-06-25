const Database = require('better-sqlite3');
const path = require('path');
const dbPath = path.join(process.env.APPDATA, 'Cursor/User/globalStorage/state.vscdb');
const db = new Database(dbPath, { readonly: true });
const rows = db.prepare('SELECT key FROM ItemTable').all();
const interesting = rows.map(r => r.key).filter(k =>
  /glass|agent|pin|project|sidebar/i.test(k)
);
console.log(interesting.join('\n'));
db.close();
