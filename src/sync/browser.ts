import { chromium, type BrowserContext, type Page } from "playwright";
import { config } from "../config.js";

let sharedContext: BrowserContext | null = null;

export async function getBrowserContext(headless = config.headless): Promise<BrowserContext> {
  if (sharedContext) {
    return sharedContext;
  }

  sharedContext = await chromium.launchPersistentContext(config.chromeProfilePath, {
    headless,
    channel: "chrome",
    viewport: { width: 1400, height: 900 },
    args: ["--disable-blink-features=AutomationControlled"],
  });

  return sharedContext;
}

export async function withPage<T>(
  fn: (page: Page) => Promise<T>,
  options?: { headless?: boolean },
): Promise<T> {
  const context = await getBrowserContext(options?.headless);
  const page = context.pages()[0] ?? (await context.newPage());
  return fn(page);
}

export async function closeBrowser(): Promise<void> {
  if (sharedContext) {
    await sharedContext.close();
    sharedContext = null;
  }
}

export async function ensureLoggedIn(page: Page): Promise<void> {
  await page.goto(config.homeBaseUrl + "/devices", { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(3000);

  const signIn = page.getByRole("button", { name: /sign in/i });
  if (await signIn.isVisible({ timeout: 2000 }).catch(() => false)) {
    throw new Error(
      "Google Home is not signed in. Run: npm run login — then sign in with robertpfox@gmail.com",
    );
  }

  const accountBtn = page.getByRole("button", { name: /Google Account/i });
  await accountBtn.waitFor({ state: "visible", timeout: 30000 });
}
