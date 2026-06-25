import { config as loadEnv } from "dotenv";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

loadEnv();

const root = resolve(import.meta.dirname, "..");

function env(key: string, fallback?: string): string {
  const value = process.env[key] ?? fallback;
  if (value === undefined) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

const databasePath = resolve(root, env("DATABASE_PATH", "./data/foxhome.db"));
mkdirSync(dirname(databasePath), { recursive: true });

const chromeProfilePath = resolve(root, env("CHROME_PROFILE_PATH", "./data/chrome-profile"));
mkdirSync(chromeProfilePath, { recursive: true });

export const config = {
  root,
  port: Number(env("PORT", "3847")),
  apiKey: env("API_KEY", "dev-key-change-in-production"),
  googleHomeId: env("GOOGLE_HOME_ID"),
  googleHomeName: env("GOOGLE_HOME_NAME", "FoxHome"),
  googleAccountEmail: env("GOOGLE_ACCOUNT_EMAIL", ""),
  databasePath,
  chromeProfilePath,
  headless: env("HEADLESS", "true") !== "false",
  homeBaseUrl: `https://home.google.com/home/${env("GOOGLE_HOME_ID")}`,
};

export function homeUrl(path: "devices" | "automations" | "cameras"): string {
  return `${config.homeBaseUrl}/${path}`;
}
