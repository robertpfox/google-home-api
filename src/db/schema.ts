export const MIGRATION_SQL = `
CREATE TABLE IF NOT EXISTS homes (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  account_email TEXT,
  base_url TEXT,
  synced_at TEXT
);

CREATE TABLE IF NOT EXISTS rooms (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  home_id TEXT NOT NULL REFERENCES homes(id),
  name TEXT NOT NULL,
  UNIQUE(home_id, name)
);

CREATE TABLE IF NOT EXISTS devices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  home_id TEXT NOT NULL REFERENCES homes(id),
  room_id INTEGER REFERENCES rooms(id),
  name TEXT NOT NULL,
  device_type TEXT,
  status_text TEXT,
  brightness_pct INTEGER,
  is_on INTEGER,
  is_locked INTEGER,
  is_offline INTEGER,
  temperature_c REAL,
  volume_pct INTEGER,
  raw_attributes TEXT,
  synced_at TEXT,
  UNIQUE(home_id, room_id, name)
);

CREATE TABLE IF NOT EXISTS automations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  home_id TEXT NOT NULL REFERENCES homes(id),
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'personal',
  starter_count INTEGER DEFAULT 0,
  action_count INTEGER DEFAULT 0,
  icon TEXT,
  enabled INTEGER DEFAULT 1,
  triggers_json TEXT,
  actions_json TEXT,
  raw_json TEXT,
  synced_at TEXT,
  UNIQUE(home_id, name, category)
);

CREATE TABLE IF NOT EXISTS commands (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  device_id INTEGER REFERENCES devices(id),
  automation_id INTEGER REFERENCES automations(id),
  command_type TEXT NOT NULL,
  payload TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  executed_at TEXT,
  result TEXT
);

CREATE TABLE IF NOT EXISTS settings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  home_id TEXT NOT NULL REFERENCES homes(id),
  category TEXT NOT NULL,
  key TEXT NOT NULL,
  value TEXT,
  synced_at TEXT,
  UNIQUE(home_id, category, key)
);

CREATE TABLE IF NOT EXISTS sync_runs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  started_at TEXT NOT NULL,
  finished_at TEXT,
  status TEXT NOT NULL,
  devices_count INTEGER DEFAULT 0,
  automations_count INTEGER DEFAULT 0,
  rooms_count INTEGER DEFAULT 0,
  error TEXT
);

CREATE INDEX IF NOT EXISTS idx_devices_home ON devices(home_id);
CREATE INDEX IF NOT EXISTS idx_devices_room ON devices(room_id);
CREATE INDEX IF NOT EXISTS idx_automations_home ON automations(home_id);
CREATE INDEX IF NOT EXISTS idx_commands_device ON commands(device_id);
`;

export interface HomeRow {
  id: string;
  name: string;
  account_email: string | null;
  base_url: string | null;
  synced_at: string | null;
}

export interface RoomRow {
  id: number;
  home_id: string;
  name: string;
}

export interface DeviceRow {
  id: number;
  home_id: string;
  room_id: number | null;
  name: string;
  device_type: string | null;
  status_text: string | null;
  brightness_pct: number | null;
  is_on: number | null;
  is_locked: number | null;
  is_offline: number | null;
  temperature_c: number | null;
  volume_pct: number | null;
  raw_attributes: string | null;
  synced_at: string | null;
}

export interface AutomationRow {
  id: number;
  home_id: string;
  name: string;
  category: string;
  starter_count: number;
  action_count: number;
  icon: string | null;
  enabled: number;
  triggers_json: string | null;
  actions_json: string | null;
  raw_json: string | null;
  synced_at: string | null;
}

export interface CommandRow {
  id: number;
  device_id: number | null;
  automation_id: number | null;
  command_type: string;
  payload: string | null;
  status: string;
  executed_at: string | null;
  result: string | null;
}

export interface SettingRow {
  id: number;
  home_id: string;
  category: string;
  key: string;
  value: string | null;
  synced_at: string | null;
}

export interface SyncRunRow {
  id: number;
  started_at: string;
  finished_at: string | null;
  status: string;
  devices_count: number;
  automations_count: number;
  rooms_count: number;
  error: string | null;
}
