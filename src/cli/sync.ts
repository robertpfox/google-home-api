import { runFullSync } from "../sync/index.js";
import { closeBrowser } from "../sync/browser.js";
import { config } from "../config.js";

const headless = process.argv.includes("--headed") ? false : config.headless;

console.log(`Syncing ${config.googleHomeName} from Google Home web...`);
console.log(`Headless: ${headless}`);

try {
  const result = await runFullSync({ headless });
  console.log("Sync complete:");
  console.log(`  Rooms: ${result.rooms}`);
  console.log(`  Devices: ${result.devices}`);
  console.log(`  Automations: ${result.automations}`);
  console.log(`  Sync run ID: ${result.syncRunId}`);
} catch (error) {
  console.error("Sync failed:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await closeBrowser();
}
