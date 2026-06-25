#Requires -Version 5.1
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

if (-not (Test-Path .env)) {
  Copy-Item .env.example .env
  Write-Host 'Created .env from .env.example — set API_KEY before exposing this server.' -ForegroundColor Yellow
}

if (-not (Test-Path node_modules)) {
  npm install
}

if (-not (Test-Path data/foxhome.db)) {
  npm run db:migrate
  npm run seed
}

Write-Host 'Starting Google Home API on http://127.0.0.1:3847' -ForegroundColor Green
npm run dev
