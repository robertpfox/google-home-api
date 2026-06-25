import { createApp } from "./api/server.js";
import { config } from "./config.js";
import { getDb } from "./db/index.js";

getDb();

const app = createApp();
app.listen(config.port, () => {
  console.log(`Google Home API running at http://127.0.0.1:${config.port}`);
  console.log(`Home: ${config.googleHomeName} (${config.googleHomeId})`);
  console.log(`Database: ${config.databasePath}`);
});
