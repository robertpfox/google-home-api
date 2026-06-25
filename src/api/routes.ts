import { Router, type Request, type Response, type NextFunction } from "express";
import { z } from "zod";
import { config } from "../config.js";
import { getDb } from "../db/index.js";
import { runFullSync } from "../sync/index.js";
import { withPage, closeBrowser } from "../sync/browser.js";
import { runCommand, type CommandType } from "../control/executor.js";

export function authMiddleware(req: Request, res: Response, next: NextFunction): void {
  const key = req.header("x-api-key") ?? req.query.api_key;
  if (key !== config.apiKey) {
    res.status(401).json({ error: "Invalid or missing API key. Use header x-api-key." });
    return;
  }
  next();
}

export const apiRouter = Router();
apiRouter.use(authMiddleware);

apiRouter.get("/health", (_req, res) => {
  res.json({
    status: "ok",
    home: config.googleHomeName,
    homeId: config.googleHomeId,
    database: config.databasePath,
  });
});

apiRouter.get("/home", (_req, res) => {
  const home = getDb().prepare(`SELECT * FROM homes WHERE id = ?`).get(config.googleHomeId);
  res.json({ home: home ?? null });
});

apiRouter.get("/rooms", (_req, res) => {
  const rooms = getDb()
    .prepare(`SELECT * FROM rooms WHERE home_id = ? ORDER BY name`)
    .all(config.googleHomeId);
  res.json({ rooms, count: rooms.length });
});

apiRouter.get("/devices", (req, res) => {
  const roomId = req.query.room_id ? Number(req.query.room_id) : null;
  const type = req.query.type as string | undefined;

  let sql = `
    SELECT d.*, r.name AS room_name
    FROM devices d
    LEFT JOIN rooms r ON r.id = d.room_id
    WHERE d.home_id = ?
  `;
  const params: unknown[] = [config.googleHomeId];

  if (roomId) {
    sql += ` AND d.room_id = ?`;
    params.push(roomId);
  }
  if (type) {
    sql += ` AND d.device_type = ?`;
    params.push(type);
  }
  sql += ` ORDER BY r.name, d.name`;

  const devices = getDb().prepare(sql).all(...params);
  res.json({ devices, count: devices.length });
});

apiRouter.get("/devices/:id", (req, res) => {
  const device = getDb()
    .prepare(
      `SELECT d.*, r.name AS room_name FROM devices d
       LEFT JOIN rooms r ON r.id = d.room_id WHERE d.id = ?`,
    )
    .get(req.params.id);
  if (!device) {
    res.status(404).json({ error: "Device not found" });
    return;
  }
  res.json({ device });
});

apiRouter.get("/automations", (req, res) => {
  const category = req.query.category as string | undefined;
  let sql = `SELECT * FROM automations WHERE home_id = ?`;
  const params: unknown[] = [config.googleHomeId];
  if (category) {
    sql += ` AND category = ?`;
    params.push(category);
  }
  sql += ` ORDER BY category, name`;
  const automations = getDb().prepare(sql).all(...params);
  res.json({ automations, count: automations.length });
});

apiRouter.get("/automations/:id", (req, res) => {
  const automation = getDb()
    .prepare(`SELECT * FROM automations WHERE id = ?`)
    .get(req.params.id);
  if (!automation) {
    res.status(404).json({ error: "Automation not found" });
    return;
  }
  res.json({ automation });
});

apiRouter.get("/settings", (_req, res) => {
  const settings = getDb()
    .prepare(`SELECT * FROM settings WHERE home_id = ? ORDER BY category, key`)
    .all(config.googleHomeId);
  res.json({ settings, count: settings.length });
});

apiRouter.get("/commands", (req, res) => {
  const limit = Math.min(Number(req.query.limit ?? 50), 200);
  const commands = getDb()
    .prepare(`SELECT * FROM commands ORDER BY id DESC LIMIT ?`)
    .all(limit);
  res.json({ commands, count: commands.length });
});

apiRouter.get("/sync/runs", (req, res) => {
  const limit = Math.min(Number(req.query.limit ?? 20), 100);
  const runs = getDb()
    .prepare(`SELECT * FROM sync_runs ORDER BY id DESC LIMIT ?`)
    .all(limit);
  res.json({ runs, count: runs.length });
});

const commandSchema = z.object({
  command_type: z.enum([
    "toggle",
    "turn_on",
    "turn_off",
    "set_brightness",
    "lock",
    "unlock",
    "run_automation",
  ]),
  device_id: z.number().int().positive().optional(),
  automation_id: z.number().int().positive().optional(),
  payload: z.record(z.unknown()).optional(),
});

apiRouter.post("/commands", async (req, res) => {
  const parsed = commandSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const { command_type, device_id, automation_id, payload } = parsed.data;
  const db = getDb();
  const now = new Date().toISOString();

  const insert = db.prepare(`
    INSERT INTO commands (device_id, automation_id, command_type, payload, status, executed_at)
    VALUES (?, ?, ?, ?, 'running', ?)
  `);
  const row = insert.run(
    device_id ?? null,
    automation_id ?? null,
    command_type,
    payload ? JSON.stringify(payload) : null,
    now,
  );
  const commandId = Number(row.lastInsertRowid);

  try {
    const result = await withPage((page) =>
      runCommand(page, command_type as CommandType, {
        deviceId: device_id,
        automationId: automation_id,
        payload,
      }),
    );

    db.prepare(`UPDATE commands SET status = 'success', result = ? WHERE id = ?`).run(
      result,
      commandId,
    );

    res.json({ ok: true, command_id: commandId, result });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    db.prepare(`UPDATE commands SET status = 'error', result = ? WHERE id = ?`).run(
      message,
      commandId,
    );
    res.status(500).json({ ok: false, command_id: commandId, error: message });
  }
});

apiRouter.post("/sync", async (req, res) => {
  const headless = req.body?.headless !== false;
  try {
    const result = await runFullSync({ headless });
    await closeBrowser();
    res.json({ ok: true, ...result });
  } catch (error) {
    await closeBrowser();
    const message = error instanceof Error ? error.message : String(error);
    res.status(500).json({ ok: false, error: message });
  }
});

apiRouter.post("/automations/:id/run", async (req, res) => {
  const automation = getDb()
    .prepare(`SELECT * FROM automations WHERE id = ?`)
    .get(req.params.id) as { id: number; name: string } | undefined;

  if (!automation) {
    res.status(404).json({ error: "Automation not found" });
    return;
  }

  const db = getDb();
  const now = new Date().toISOString();
  const row = db
    .prepare(
      `INSERT INTO commands (automation_id, command_type, payload, status, executed_at)
       VALUES (?, 'run_automation', ?, 'running', ?)`,
    )
    .run(automation.id, JSON.stringify({ name: automation.name }), now);
  const commandId = Number(row.lastInsertRowid);

  try {
    const result = await withPage((page) =>
      runCommand(page, "run_automation", {
        automationId: automation.id,
        payload: { name: automation.name },
      }),
    );
    db.prepare(`UPDATE commands SET status = 'success', result = ? WHERE id = ?`).run(
      result,
      commandId,
    );
    res.json({ ok: true, command_id: commandId, result });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    db.prepare(`UPDATE commands SET status = 'error', result = ? WHERE id = ?`).run(
      message,
      commandId,
    );
    res.status(500).json({ ok: false, command_id: commandId, error: message });
  }
});
