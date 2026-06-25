const Database = require('better-sqlite3');
const path = require('path');
const dbPath = path.join(process.env.APPDATA, 'Cursor/User/globalStorage/state.vscdb');
const db = new Database(dbPath, { readonly: true });
const keys = ['cursor/pinnedComposers', 'cursor/glassSidebarSettings'];
for (const key of keys) {
  for (const scope of [0, 1, -1]) {
    const row = db.prepare('SELECT value FROM ItemTable WHERE key = ?').get(key);
    if (row) {
      console.log('GLOBAL', key, '=', row.value.toString('utf8'));
      break;
    }
  }
}
// search any key containing pinnedComposer
const rows = db.prepare("SELECT key, value FROM ItemTable WHERE key LIKE '%pinned%'").all();
for (const r of rows) console.log(r.key, '=', r.value.toString('utf8').slice(0, 500));
db.close();

// workspace storage
const wsDirs = [
  'd64672e2b97e1db1916b7de1df45d25a',
  'empty-window',
  '9da621dea5766ba21a9b054dd4b5211d',
];
const base = path.join(process.env.APPDATA, 'Cursor/User/workspaceStorage');
for (const ws of wsDirs) {
  const p = path.join(base, ws, 'state.vscdb');
  try {
    const wdb = new Database(p, { readonly: true });
    const row = wdb.prepare("SELECT value FROM ItemTable WHERE key = 'cursor/pinnedComposers'").get();
    if (row) console.log('WS', ws, '=', row.value.toString('utf8'));
    wdb.close();
  } catch {}
}
