# Google Home API — Agent context

## Project

REST API + SQLite database for **FoxHome** Google Home (`robertpfox@gmail.com`).

- **Path:** `C:\cursor\cursor-agents\google-home-api`
- **API:** http://127.0.0.1:3847
- **GitHub:** https://github.com/robertpfox/google-home-api
- **Cursor agent:** `.cursor/agents/google-home.md` (name: `google-home`)

## Quick commands

```powershell
.\start.ps1          # start API
npm run sync         # pull from Google Home web
npm run login        # one-time Google sign-in for Playwright
```

## API auth

Header: `x-api-key` (value from `.env` → `API_KEY`)

## Learned User Preferences

- Use branch name prefix `cursor/` for feature branches (e.g. `cursor/google-home-api-setup`).
- Wants custom agents visible and pinned in Cursor 3 Glass sidebar; Pinned uses workspace DB `cursor/pinnedComposers`, not only `.cursor/agents/` subagent files.
- Prefers MCP tools (`google-home` server) over direct REST when controlling FoxHome from Cursor agents.

## Learned Workspace Facts

- All agent projects live under `C:\cursor\cursor-agents\` (migrated from `C:\Users\IT\Projects\`, OneDrive Cursor, and GitHub folders).
- Cursor config copy at `C:\cursor\.cursor`; junction from `C:\Users\IT\.cursor` pending — run `C:\cursor\finish-cursor-move.ps1` after fully quitting Cursor.
- FoxHome sync uses Playwright against `home.google.com`; no Google Cloud project required for initial setup.
- SQLite database at `data/foxhome.db` (devices, rooms, automations, settings, command log).
- Related GitHub repos under `robertpfox`: `openclaw-agent` (OpenClaw + Grok bridge), `cursor` (shared Cursor 3 MCP/agents config).
- Sibling project `openclaw-agent` hosts the `openclaw-grok` subagent; Glass pin script is `scripts/pin-openclaw-grok-glass-agent.cjs`.
- OpenClaw gateway runs at http://127.0.0.1:18789 (separate from this API on port 3847).
