import { withPage, ensureLoggedIn } from "./browser.js";
import { scrapeAutomations, scrapeDevices, scrapeSettings, persistSync } from "./scraper.js";
import { getDb } from "../db/index.js";
import { config } from "../config.js";

export interface SyncResult {
  devices: number;
  automations: number;
  rooms: number;
  syncRunId: number;
}

export async function runFullSync(options?: { headless?: boolean }): Promise<SyncResult> {
  const db = getDb();
  const startedAt = new Date().toISOString();
  const insertRun = db.prepare(`
    INSERT INTO sync_runs (started_at, status) VALUES (?, 'running')
  `);
  const run = insertRun.run(startedAt);
  const syncRunId = Number(run.lastInsertRowid);

  try {
    const result = await withPage(async (page) => {
      await ensureLoggedIn(page);
      const [devices, automations, settings] = await Promise.all([
        scrapeDevices(page),
        scrapeAutomations(page),
        scrapeSettings(page),
      ]);
      return persistSync(devices, automations, settings);
    }, options);

    db.prepare(`
      UPDATE sync_runs SET
        finished_at = ?, status = 'success',
        devices_count = ?, automations_count = ?, rooms_count = ?
      WHERE id = ?
    `).run(new Date().toISOString(), result.devices, result.automations, result.rooms, syncRunId);

    return { ...result, syncRunId };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    db.prepare(`
      UPDATE sync_runs SET finished_at = ?, status = 'error', error = ? WHERE id = ?
    `).run(new Date().toISOString(), message, syncRunId);
    throw error;
  }
}

export { config };
