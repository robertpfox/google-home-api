const Database = require('better-sqlite3');
const path = require('path');
const dbPath = path.join(process.env.APPDATA, 'Cursor/User/globalStorage/state.vscdb');
const db = new Database(dbPath, { readonly: true });
const row = db.prepare('SELECT value FROM ItemTable WHERE key = ?').get('glass.localAgentProjects.v1');
const projects = JSON.parse(row.value.toString('utf8'));
console.log('Fields on first project:', Object.keys(projects[0]));
console.log('Sample:', JSON.stringify(projects[0], null, 2));
// search all keys in db for pinned local agents list
const rows = db.prepare("SELECT key, value FROM ItemTable WHERE value LIKE '%isPinned%' OR key LIKE '%pinned%Agent%' OR key LIKE '%pinned%Project%'").all();
for (const r of rows) {
  console.log('\nKEY:', r.key);
  console.log(r.value.toString('utf8').slice(0, 2000));
}
db.close();
