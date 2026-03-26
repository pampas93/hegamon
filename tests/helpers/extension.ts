import path from "path";
import { chromium, type BrowserContext, type Page } from "playwright";

const EXTENSION_PATH = path.resolve(__dirname, "../../extension");

export interface ExtensionHandle {
  context: BrowserContext;
  extensionId: string;
  /** Opens the extension popup in a new page and returns it */
  openPopup: () => Promise<Page>;
  close: () => Promise<void>;
}

/**
 * Launch Chromium with the Hegemon extension loaded.
 * Returns the browser context + a helper to open the popup.
 */
export async function launchWithExtension(): Promise<ExtensionHandle> {
  const userDataDir = path.resolve(
    __dirname,
    "../.tmp-profile-" + Date.now()
  );

  const context = await chromium.launchPersistentContext(userDataDir, {
    headless: false,
    args: [
      `--disable-extensions-except=${EXTENSION_PATH}`,
      `--load-extension=${EXTENSION_PATH}`,
      "--no-first-run",
      "--disable-default-apps",
    ],
    viewport: { width: 1440, height: 900 },
  });

  // Wait for the extension's service worker to register so we can grab the ID
  let extensionId: string;

  // Try to get extension ID from service workers
  const workers = context.serviceWorkers();
  if (workers.length > 0) {
    extensionId = workers[0].url().split("/")[2];
  } else {
    const sw = await context.waitForEvent("serviceworker");
    extensionId = sw.url().split("/")[2];
  }

  async function openPopup(): Promise<Page> {
    const popup = await context.newPage();
    await popup.goto(
      `chrome-extension://${extensionId}/popup/popup.html`,
      { waitUntil: "domcontentloaded" }
    );
    // Wait for the popup JS to initialize
    await popup.waitForSelector("#btn-record");
    return popup;
  }

  async function close() {
    await context.close();
    // Clean up temp profile
    const fs = await import("fs");
    fs.rmSync(userDataDir, { recursive: true, force: true });
  }

  return { context, extensionId, openPopup, close };
}
