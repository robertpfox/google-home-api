import { chromium } from "playwright";
import { config, homeUrl } from "../src/config.js";

console.log("Opening Chrome for Google Home sign-in...");
console.log(`Profile: ${config.chromeProfilePath}`);
console.log(`After sign-in, you should see FoxHome devices at:`);
console.log(`  ${homeUrl("devices")}`);

const context = await chromium.launchPersistentContext(config.chromeProfilePath, {
  headless: false,
  channel: "chrome",
  viewport: { width: 1400, height: 900 },
});

const page = context.pages()[0] ?? (await context.newPage());
await page.goto(homeUrl("devices"), { waitUntil: "domcontentloaded" });

console.log("\nSign in with robertpfox@gmail.com if prompted.");
console.log("Close the browser window when done — profile is saved for sync/API commands.\n");

await new Promise<void>((resolve) => {
  context.on("close", () => resolve());
});
