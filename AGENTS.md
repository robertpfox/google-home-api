# Google Home API — Agent context

## Project

REST API + SQLite database for **FoxHome** Google Home (`robertpfox@gmail.com`).

- **Path:** `C:\Users\IT\Projects\google-home-api`
- **API:** http://127.0.0.1:3847
- **Cursor agent:** `.cursor/agents/google-home.md` (name: `google-home`)

## Quick commands

```powershell
.\start.ps1          # start API
npm run sync         # pull from Google Home web
npm run login        # one-time Google sign-in for Playwright
```

## API auth

Header: `x-api-key` (value from `.env` → `API_KEY`)
