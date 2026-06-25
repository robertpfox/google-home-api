const Database = require('better-sqlite3');
const path = require('path');
const dbPath = path.join(process.env.APPDATA, 'Cursor/User/globalStorage/state.vscdb');
const db = new Database(dbPath);
const keys = db.prepare(
  "SELECT key FROM ItemTable WHERE key LIKE 'agentData.cacheStorage.agentEnvironment.slashMenuItems.%'"
).all();
const del = db.prepare('DELETE FROM ItemTable WHERE key = ?');
let n = 0;
for (const { key } of keys) {
  del.run(key);
  n++;
}
console.log(`Cleared ${n} slash-menu cache entries. Reload Cursor window to rescan agents.`);
db.close();
