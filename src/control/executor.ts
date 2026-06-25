import type { Page } from "playwright";
import { homeUrl } from "../config.js";
import { ensureLoggedIn } from "../sync/browser.js";
import { getDb } from "../db/index.js";
import type { DeviceRow } from "../db/schema.js";

export type CommandType =
  | "toggle"
  | "turn_on"
  | "turn_off"
  | "set_brightness"
  | "lock"
  | "unlock"
  | "run_automation";

export interface CommandRequest {
  commandType: CommandType;
  payload?: Record<string, unknown>;
}

export async function executeDeviceCommand(
  page: Page,
  device: DeviceRow,
  request: CommandRequest,
): Promise<string> {
  await page.goto(homeUrl("devices"), { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(3000);

  const room = device.room_id
    ? (getDb().prepare(`SELECT name FROM rooms WHERE id = ?`).get(device.room_id) as { name: string })
    : null;

  if (room) {
    const roomBtn = page.getByRole("button", { name: room.name, exact: true });
    if (await roomBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await roomBtn.click();
      await page.waitForTimeout(500);
    }
  }

  const devicePattern = new RegExp(device.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  const deviceBtn = page.getByRole("button", { name: devicePattern }).first();
  await deviceBtn.waitFor({ state: "visible", timeout: 15000 });

  switch (request.commandType) {
    case "toggle":
    case "turn_on":
    case "turn_off":
      await deviceBtn.click();
      await page.waitForTimeout(1500);
      return `Clicked device: ${device.name}`;

    case "set_brightness": {
      const pct = Number(request.payload?.brightness ?? request.payload?.brightness_pct);
      if (!Number.isFinite(pct) || pct < 0 || pct > 100) {
        throw new Error("set_brightness requires payload.brightness (0-100)");
      }
      await deviceBtn.click();
      await page.waitForTimeout(1000);
      const slider = page.locator('input[type="range"], [role="slider"]').first();
      if (await slider.isVisible({ timeout: 3000 }).catch(() => false)) {
        await slider.fill(String(pct));
        return `Set ${device.name} brightness to ${pct}%`;
      }
      return `Opened ${device.name} controls (slider not found — may need manual adjustment)`;
    }

    case "lock":
    case "unlock":
      await deviceBtn.click();
      await page.waitForTimeout(1500);
      return `Toggled lock: ${device.name}`;

    default:
      throw new Error(`Unsupported command: ${request.commandType}`);
  }
}

export async function executeAutomation(
  page: Page,
  automationName: string,
): Promise<string> {
  await page.goto(homeUrl("automations"), { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(3000);

  const card = page.locator("text=" + automationName).first();
  await card.waitFor({ state: "visible", timeout: 15000 });

  const container = card.locator("xpath=ancestor::*[contains(@class,'')][1]");
  const playBtn = container.getByRole("button", { name: /Start automation/i }).first();

  if (await playBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
    await playBtn.click();
    return `Started automation: ${automationName}`;
  }

  const allPlay = page.getByRole("button", { name: /Start automation/i });
  const count = await allPlay.count();
  for (let i = 0; i < count; i++) {
    const btn = allPlay.nth(i);
    const parentText = (await btn.locator("xpath=ancestor::*[position()<=5]").allTextContents())
      .flat()
      .join(" ");
    if (parentText.includes(automationName)) {
      await btn.click();
      return `Started automation: ${automationName}`;
    }
  }

  throw new Error(`Could not find play button for automation: ${automationName}`);
}

export async function runCommand(
  page: Page,
  commandType: CommandType,
  options: { deviceId?: number; automationId?: number; payload?: Record<string, unknown> },
): Promise<string> {
  await ensureLoggedIn(page);

  if (commandType === "run_automation") {
    const automation = options.automationId
      ? (getDb().prepare(`SELECT name FROM automations WHERE id = ?`).get(options.automationId) as
          | { name: string }
          | undefined)
      : null;
    const name = automation?.name ?? String(options.payload?.name ?? "");
    if (!name) throw new Error("run_automation requires automationId or payload.name");
    return executeAutomation(page, name);
  }

  if (!options.deviceId) {
    throw new Error("Device commands require deviceId");
  }

  const device = getDb()
    .prepare(`SELECT * FROM devices WHERE id = ?`)
    .get(options.deviceId) as DeviceRow | undefined;

  if (!device) {
    throw new Error(`Device not found: ${options.deviceId}`);
  }

  return executeDeviceCommand(page, device, {
    commandType,
    payload: options.payload,
  });
}
