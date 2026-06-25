const Database = require('better-sqlite3');
const path = require('path');
const dbPath = path.join(process.env.APPDATA, 'Cursor/User/globalStorage/state.vscdb');
const db = new Database(dbPath, { readonly: true });
const row = db.prepare('SELECT value FROM ItemTable WHERE key = ?').get('composer.composerHeaders');
const data = JSON.parse(row.value.toString('utf8'));
const composers = data.allComposers || [];
for (const c of composers) {
  const s = JSON.stringify(c);
  if (s.includes('pin') || s.includes('Pin') || c.name?.includes('trading') || c.name?.includes('DayTrade')) {
    console.log(JSON.stringify(c, null, 2).slice(0, 1500));
    console.log('---');
  }
}
db.close();
