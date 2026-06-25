const Database = require('better-sqlite3');
const path = require('path');
const dbPath = path.join(process.env.APPDATA, 'Cursor/User/globalStorage/state.vscdb');
const db = new Database(dbPath, { readonly: true });
const row = db.prepare('SELECT value FROM ItemTable WHERE key = ?').get('composer.composerHeaders');
const data = JSON.parse(row.value.toString('utf8'));
const pinnedId = 'd090b623-47c6-4730-a7b8-f48e0cbea57e';
const currentId = '2149ebd4-a41f-4ead-876c-527d4a8f86d7';
for (const id of [pinnedId, currentId]) {
  const c = data.allComposers.find(x => x.composerId === id);
  console.log('===', id, c?.name, '===');
  console.log(JSON.stringify(c, null, 2));
}
db.close();
