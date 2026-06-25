# Google Home API

REST API for **FoxHome** that syncs Google Home devices, automations, and settings into SQLite and exposes control endpoints.

Uses Google Home for web (`home.google.com`) with Playwright — no Google Cloud project required for the initial setup.

## Cursor agent

The **Google Home (FoxHome)** agent is registered for Cursor's Agents panel:

| Location | Purpose |
|----------|---------|
| `.cursor/agents/google-home.md` | Project agent (this repo) |
| `agents/google-home.md` | Plugin/agent bundle |
| `~/.cursor/agents/google-home.md` | User-level (all workspaces) |

**To see it in Cursor:**

1. Open this folder as your workspace: `C:\cursor\cursor-agents\google-home-api`
2. **Reload Window** (Command Palette → "Developer: Reload Window")
3. Open **Agents** and select **Google Home (FoxHome)** (`google-home`)
4. In **Cursor Settings → MCP**, enable the **google-home** server (project `.cursor/mcp.json` + global `~/.cursor/mcp.json`)

## Quick start

```powershell
cd C:\cursor\cursor-agents\google-home-api
copy .env.example .env
npm install
npm run db:migrate
npm run login          # sign in once with robertpfox@gmail.com
npm run sync           # pull devices + automations into SQLite
npm run dev            # start API on http://127.0.0.1:3847
```

## API (all routes require `x-api-key` header)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Service status |
| GET | `/api/home` | Home metadata |
| GET | `/api/rooms` | All rooms |
| GET | `/api/devices` | Devices (`?room_id=`, `?type=light`) |
| GET | `/api/devices/:id` | Single device |
| GET | `/api/automations` | Routines (`?category=household`) |
| GET | `/api/automations/:id` | Single automation |
| GET | `/api/settings` | Account + home settings |
| GET | `/api/commands` | Command history |
| GET | `/api/sync/runs` | Sync history |
| POST | `/api/sync` | Re-sync from Google Home web |
| POST | `/api/commands` | Execute device or automation command |
| POST | `/api/automations/:id/run` | Run a routine |

### Examples

```powershell
$headers = @{ "x-api-key" = "change-me-to-a-long-random-string" }

# List devices
Invoke-RestMethod http://127.0.0.1:3847/api/devices -Headers $headers

# Re-sync database
Invoke-RestMethod -Method POST http://127.0.0.1:3847/api/sync -Headers $headers

# Run "Dim Lights" automation (after sync)
Invoke-RestMethod -Method POST http://127.0.0.1:3847/api/automations/5/run -Headers $headers

# Toggle a device
$body = @{ command_type = "toggle"; device_id = 12 } | ConvertTo-Json
Invoke-RestMethod -Method POST http://127.0.0.1:3847/api/commands -Headers $headers -Body $body -ContentType "application/json"
```

## Database

SQLite at `./data/foxhome.db`:

- `homes` — FoxHome metadata
- `rooms` — room names from Google Home
- `devices` — lights, locks, speakers, sensors, cameras
- `automations` — household + personal routines with starter/action counts
- `commands` — audit log of API control actions
- `settings` — account, subscription, home config
- `sync_runs` — sync job history

## Architecture

```
Google Home Web (home.google.com)
        │
        ▼ Playwright sync + control
┌───────────────────┐
│  google-home-api  │
│  Express REST API │
└─────────┬─────────┘
          ▼
    SQLite (foxhome.db)
```

## Official Google APIs (future)

Google's new [Home APIs](https://developers.home.google.com/apis) (Device, Structure, Automation) require developer waitlist approval. This project can add an official adapter later; the database schema is designed to hold data from either source.

## Environment

See `.env.example` for `GOOGLE_HOME_ID`, `API_KEY`, `PORT`, and Chrome profile path.
