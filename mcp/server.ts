#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { config as loadEnv } from "dotenv";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
loadEnv({ path: resolve(root, ".env") });

const API_BASE = process.env.GOOGLE_HOME_API_URL ?? "http://127.0.0.1:3847";
const API_KEY = process.env.API_KEY ?? "change-me-to-a-long-random-string";

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      "x-api-key": API_KEY,
      ...(init?.headers ?? {}),
    },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(typeof body.error === "string" ? body.error : JSON.stringify(body));
  }
  return body as T;
}

const server = new McpServer({
  name: "google-home",
  version: "1.0.0",
});

server.tool(
  "health",
  "Check google-home-api server health",
  {},
  async () => ({
    content: [{ type: "text", text: JSON.stringify(await api("/api/health"), null, 2) }],
  }),
);

server.tool(
  "list_devices",
  "List FoxHome devices (optional filters: room_id, type)",
  {
    room_id: z.number().optional(),
    type: z.string().optional(),
  },
  async ({ room_id, type }) => {
    const params = new URLSearchParams();
    if (room_id) params.set("room_id", String(room_id));
    if (type) params.set("type", type);
    const q = params.toString();
    const data = await api(`/api/devices${q ? `?${q}` : ""}`);
    return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
  },
);

server.tool(
  "list_automations",
  "List FoxHome automations/routines",
  {
    category: z.enum(["household", "personal"]).optional(),
  },
  async ({ category }) => {
    const q = category ? `?category=${category}` : "";
    const data = await api(`/api/automations${q}`);
    return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
  },
);

server.tool(
  "list_settings",
  "List FoxHome account and home settings",
  {},
  async () => ({
    content: [{ type: "text", text: JSON.stringify(await api("/api/settings"), null, 2) }],
  }),
);

server.tool(
  "sync",
  "Re-sync devices and automations from Google Home web into the database",
  {},
  async () => ({
    content: [{ type: "text", text: JSON.stringify(await api("/api/sync", { method: "POST", body: "{}" }), null, 2) }],
  }),
);

server.tool(
  "run_command",
  "Execute a device or automation command",
  {
    command_type: z.enum([
      "toggle",
      "turn_on",
      "turn_off",
      "set_brightness",
      "lock",
      "unlock",
      "run_automation",
    ]),
    device_id: z.number().optional(),
    automation_id: z.number().optional(),
    payload: z.record(z.unknown()).optional(),
  },
  async (args) => {
    const data = await api("/api/commands", {
      method: "POST",
      body: JSON.stringify(args),
    });
    return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
  },
);

server.tool(
  "run_automation",
  "Run a FoxHome routine by automation id",
  { automation_id: z.number() },
  async ({ automation_id }) => {
    const data = await api(`/api/automations/${automation_id}/run`, { method: "POST", body: "{}" });
    return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
  },
);

const transport = new StdioServerTransport();
await server.connect(transport);
