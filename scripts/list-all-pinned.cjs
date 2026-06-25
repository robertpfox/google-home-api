const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const base = path.join(process.env.APPDATA, 'Cursor/User/workspaceStorage');
for (const name of fs.readdirSync(base)) {
  const p = path.join(base, name, 'state.vscdb');
  if (!fs.existsSync(p)) continue;
  try {
    const db = new Database(p, { readonly: true });
    const row = db.prepare("SELECT value FROM ItemTable WHERE key = 'cursor/pinnedComposers'").get();
    if (row) console.log(name, '=', row.value.toString('utf8'));
    db.close();
  } catch (e) {
    console.log(name, 'error', e.message);
  }
}
