import type { Page } from "playwright";
import { config, homeUrl } from "../config.js";
import { getDb } from "../db/index.js";
import type { ParsedAutomation, ParsedDevice } from "./parser.js";
import { parseAutomationCard, parseDeviceButtonLabel } from "./parser.js";
import { ensureLoggedIn } from "./browser.js";

export async function scrapeDevices(page: Page): Promise<ParsedDevice[]> {
  await page.goto(homeUrl("devices"), { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(4000);

  const devices = await page.evaluate(() => {
    const results: Array<{ roomName: string; label: string; temperatureC: number | null }> = [];
    let currentRoom = "Unassigned";

    const headings = document.querySelectorAll("h2");
    const roomNames = Array.from(headings).map((h) => h.textContent?.trim() ?? "");

    const buttons = Array.from(document.querySelectorAll("button"));
    for (const btn of buttons) {
      const label = btn.getAttribute("aria-label") ?? btn.textContent?.trim() ?? "";
      if (!label || label === "Expand device group") continue;

      const roomHeading = btn.closest("section")?.querySelector("h2");
      if (roomHeading?.textContent) {
        currentRoom = roomHeading.textContent.trim();
      }

      const tempMatch = label.match(/(\d+(?:\.\d+)?)\s*°C/);
      if (tempMatch) {
        results.push({
          roomName: currentRoom,
          label,
          temperatureC: Number(tempMatch[1]),
        });
        continue;
      }

      if (
        label.includes("on •") ||
        label.includes("off") ||
        label.includes("Offline") ||
        label.includes("Locked") ||
        label.includes("Playing") ||
        label.includes("Stopped") ||
        label.includes("Loading") ||
        label.includes("On •") ||
        label.includes("Off")
      ) {
        results.push({ roomName: currentRoom, label, temperatureC: null });
      }
    }

    for (const name of roomNames) {
      if (!name) continue;
    }

    return results;
  });

  const parsed: ParsedDevice[] = [];
  for (const item of devices) {
    const device = parseDeviceButtonLabel(item.label, item.roomName);
    if (device) {
      if (item.temperatureC !== null) {
        device.temperatureC = item.temperatureC;
        device.deviceType = "sensor";
      }
      parsed.push(device);
    }
  }

  return parsed;
}

export async function scrapeAutomations(page: Page): Promise<ParsedAutomation[]> {
  await page.goto(homeUrl("automations"), { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(4000);

  const cards = await page.evaluate(() => {
    const results: Array<{ name: string; starters: number; actions: number; category: string }> = [];
    const body = document.body.innerText;
    const lines = body.split("\n").map((l) => l.trim()).filter(Boolean);

    let category: "household" | "personal" = "personal";
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (line === "Household routines") {
        category = "household";
        continue;
      }
      if (line === "Personal routines") {
        category = "personal";
        continue;
      }

      const countMatch = line.match(/^(\d+)\s+starter[s]?\s+•\s+(\d+)\s+action[s]?$/i);
      if (countMatch && i > 0) {
        const name = lines[i - 1];
        if (
          name &&
          !name.includes("starter") &&
          name !== "Automations" &&
          name !== "Household routines" &&
          name !== "Personal routines" &&
          name !== "Add new"
        ) {
          results.push({
            name,
            starters: Number(countMatch[1]),
            actions: Number(countMatch[2]),
            category,
          });
        }
      }
    }
    return results;
  });

  return cards.map((card) => ({
    name: card.name,
    category: card.category as "household" | "personal",
    starterCount: card.starters,
    actionCount: card.actions,
    icon: null,
  }));
}

export async function scrapeSettings(page: Page): Promise<Array<{ category: string; key: string; value: string }>> {
  await ensureLoggedIn(page);
  const settings: Array<{ category: string; key: string; value: string }> = [];

  const accountBtn = page.getByRole("button", { name: /Google Account/i });
  const accountText = (await accountBtn.textContent()) ?? "";
  settings.push({
    category: "account",
    key: "google_account",
    value: accountText.replace(/\s+/g, " ").trim(),
  });

  settings.push({
    category: "home",
    key: "home_name",
    value: config.googleHomeName,
  });

  settings.push({
    category: "home",
    key: "home_id",
    value: config.googleHomeId,
  });

  settings.push({
    category: "home",
    key: "base_url",
    value: config.homeBaseUrl,
  });

  const premium = await page.getByRole("link", { name: /Google Home Premium/i }).isVisible().catch(() => false);
  settings.push({
    category: "subscription",
    key: "google_home_premium",
    value: String(premium),
  });

  return settings;
}

export function persistSync(
  devices: ParsedDevice[],
  automations: ParsedAutomation[],
  settings: Array<{ category: string; key: string; value: string }>,
): { devices: number; automations: number; rooms: number } {
  const db = getDb();
  const now = new Date().toISOString();

  const upsertHome = db.prepare(`
    INSERT INTO homes (id, name, account_email, base_url, synced_at)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      account_email = excluded.account_email,
      base_url = excluded.base_url,
      synced_at = excluded.synced_at
  `);
  upsertHome.run(
    config.googleHomeId,
    config.googleHomeName,
    config.googleAccountEmail,
    config.homeBaseUrl,
    now,
  );

  const upsertRoom = db.prepare(`
    INSERT INTO rooms (home_id, name) VALUES (?, ?)
    ON CONFLICT(home_id, name) DO UPDATE SET name = excluded.name
  `);
  const getRoomId = db.prepare(`SELECT id FROM rooms WHERE home_id = ? AND name = ?`);

  const roomNames = [...new Set(devices.map((d) => d.roomName))];
  for (const roomName of roomNames) {
    upsertRoom.run(config.googleHomeId, roomName);
  }

  const upsertDevice = db.prepare(`
    INSERT INTO devices (
      home_id, room_id, name, device_type, status_text, brightness_pct,
      is_on, is_locked, is_offline, temperature_c, volume_pct, raw_attributes, synced_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(home_id, room_id, name) DO UPDATE SET
      device_type = excluded.device_type,
      status_text = excluded.status_text,
      brightness_pct = excluded.brightness_pct,
      is_on = excluded.is_on,
      is_locked = excluded.is_locked,
      is_offline = excluded.is_offline,
      temperature_c = excluded.temperature_c,
      volume_pct = excluded.volume_pct,
      raw_attributes = excluded.raw_attributes,
      synced_at = excluded.synced_at
  `);

  for (const device of devices) {
    const room = getRoomId.get(config.googleHomeId, device.roomName) as { id: number } | undefined;
    upsertDevice.run(
      config.googleHomeId,
      room?.id ?? null,
      device.name,
      device.deviceType,
      device.statusText,
      device.brightnessPct,
      device.isOn === null ? null : device.isOn ? 1 : 0,
      device.isLocked === null ? null : device.isLocked ? 1 : 0,
      device.isOffline ? 1 : 0,
      device.temperatureC,
      device.volumePct,
      JSON.stringify(device),
      now,
    );
  }

  const upsertAutomation = db.prepare(`
    INSERT INTO automations (
      home_id, name, category, starter_count, action_count, icon, enabled, raw_json, synced_at
    ) VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)
    ON CONFLICT(home_id, name, category) DO UPDATE SET
      starter_count = excluded.starter_count,
      action_count = excluded.action_count,
      icon = excluded.icon,
      raw_json = excluded.raw_json,
      synced_at = excluded.synced_at
  `);

  for (const automation of automations) {
    upsertAutomation.run(
      config.googleHomeId,
      automation.name,
      automation.category,
      automation.starterCount,
      automation.actionCount,
      automation.icon,
      JSON.stringify(automation),
      now,
    );
  }

  const upsertSetting = db.prepare(`
    INSERT INTO settings (home_id, category, key, value, synced_at)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(home_id, category, key) DO UPDATE SET
      value = excluded.value,
      synced_at = excluded.synced_at
  `);

  for (const setting of settings) {
    upsertSetting.run(config.googleHomeId, setting.category, setting.key, setting.value, now);
  }

  return {
    devices: devices.length,
    automations: automations.length,
    rooms: roomNames.length,
  };
}
