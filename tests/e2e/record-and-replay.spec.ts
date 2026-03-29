import { test, expect, type Page } from "@playwright/test";
import { launchWithExtension, type ExtensionHandle } from "../helpers/extension";
import { startTestServer, stopTestServer } from "../helpers/test-server";
import path from "path";

const SCREENSHOTS_DIR = path.resolve(__dirname, "../screenshots");

let ext: ExtensionHandle;
let baseUrl: string;

test.beforeAll(async () => {
  baseUrl = await startTestServer();
});

test.afterAll(() => {
  stopTestServer();
});

test.afterEach(async () => {
  if (ext) await ext.close();
});

// ── Helpers ──

async function screenshot(page: Page, name: string) {
  await page.screenshot({
    path: path.join(SCREENSHOTS_DIR, `${name}.png`),
    fullPage: false,
  });
}

async function withPopup(
  ext: ExtensionHandle,
  fn: (popup: Page) => Promise<void>
) {
  const popup = await ext.openPopup();
  await fn(popup);
  await popup.close();
}

// ── The Test ──

test("Record a Go-Live flow and replay it with correct tooltips", async () => {
  // ── Setup ──
  ext = await launchWithExtension();
  const appPage = ext.context.pages()[0] || (await ext.context.newPage());

  await appPage.goto(baseUrl, { waitUntil: "networkidle" });
  await appPage.waitForTimeout(1000);
  await screenshot(appPage, "00-home-loaded");

  // ────────────────────────────────────────────
  // PHASE 1: RECORDING
  // ────────────────────────────────────────────

  await withPopup(ext, async (popup) => {
    await popup.click("#btn-record");
    await expect(popup.locator("#btn-record")).toContainText("Stop Recording");
  });

  // Reload to activate recorder via webNavigation.onCompleted
  await appPage.reload({ waitUntil: "networkidle" });
  await appPage.waitForTimeout(2000);

  // Step 1: Click "Go Live"
  await appPage.click('a:has-text("Go Live")');
  await appPage.waitForURL("**/live-stream", { timeout: 10_000 });
  await appPage.waitForTimeout(2000);
  await screenshot(appPage, "01-rec-go-live");

  // Step 2: Click "Low Latency" radio
  const lowLatencyRadio = appPage
    .locator("label", { hasText: "Reduced delay" })
    .locator('input[type="radio"]');
  await lowLatencyRadio.scrollIntoViewIfNeeded();
  await appPage.waitForTimeout(500);
  await lowLatencyRadio.click();
  await appPage.waitForTimeout(2000);
  await screenshot(appPage, "02-rec-low-latency");

  // Step 3: Click on blocked words input (typing is no longer recorded)
  const blockedWordsInput = appPage.locator(
    'input[placeholder="Enter words separated by commas..."]'
  );
  await blockedWordsInput.scrollIntoViewIfNeeded();
  await appPage.waitForTimeout(500);
  await blockedWordsInput.click();
  await appPage.waitForTimeout(2000);
  await screenshot(appPage, "03-rec-blocked-words");

  // Step 4: Click "Go Live Now"
  const goLiveNowBtn = appPage.locator('button:has-text("Go Live Now")');
  await goLiveNowBtn.scrollIntoViewIfNeeded();
  await appPage.waitForTimeout(500);
  await goLiveNowBtn.click();
  await appPage.waitForTimeout(2000);
  await screenshot(appPage, "04-rec-go-live-now");

  // Stop recording and save
  let totalSteps = 0;
  await withPopup(ext, async (popup) => {
    await popup.click("#btn-record");
    await popup.waitForSelector("#save-section:not(.hidden)", { timeout: 5000 });
    await popup.fill("#guide-name", "Go Live Flow");
    await popup.click("#btn-save");
    await popup.waitForSelector(".guide-card", { timeout: 5000 });

    const meta = await popup.locator(".guide-card .guide-meta").first().textContent();
    const match = meta?.match(/(\d+) steps/);
    totalSteps = match ? parseInt(match[1]) : 0;
  });

  console.log(`Recorded ${totalSteps} steps`);
  await screenshot(appPage, "05-recording-saved");

  // ────────────────────────────────────────────
  // PHASE 2: PLAYBACK & VERIFICATION
  // ────────────────────────────────────────────

  // Get the guide ID from the popup
  let guideId = "";
  await withPopup(ext, async (popup) => {
    guideId = await popup.evaluate(async () => {
      const resp: any = await new Promise((resolve) =>
        chrome.runtime.sendMessage({ type: "GET_GUIDES" }, resolve)
      );
      return resp?.guides?.[0]?.id || "";
    });
  });
  console.log(`Guide ID: ${guideId}`);

  // Use the APP PAGE (a real tab with content scripts) for playback.
  // Navigate back to home so playback starts from the right URL.
  await appPage.goto(baseUrl, { waitUntil: "networkidle" });
  await appPage.waitForTimeout(1000);

  // Start playback via the postMessage bridge (content script -> service worker)
  await appPage.evaluate((id: string) => {
    window.postMessage({ type: "HEGEMON_START_PLAYBACK", guideId: id }, "*");
  }, guideId);

  // The extension should navigate this tab to step 1 URL (already on home)
  // or show the first tooltip directly
  await appPage.waitForTimeout(2000);

  // Step 1: "Go Live" tooltip should appear on home page
  {
    const tooltip = appPage.locator(".hegemon-tooltip");
    await tooltip.waitFor({ state: "visible", timeout: 15_000 });
    const body = await tooltip.locator(".hegemon-tooltip-body").textContent();
    console.log(`  Step 1: ${body}`);
    await screenshot(appPage, "06-play-step1");

    // Click the actual "Go Live" link to navigate
    await appPage.locator('a:has-text("Go Live")').click();
    await appPage.waitForURL("**/live-stream", { timeout: 10_000 });
    await appPage.waitForTimeout(3000);
  }

  // All remaining steps are on /live-stream — walk through with Skip
  const seenSteps: Array<{ header: string; body: string }> = [];

  for (let i = 0; i < totalSteps + 2; i++) {
    const tooltip = appPage.locator(".hegemon-tooltip");
    const banner = appPage.locator(".hegemon-complete-banner");

    try {
      await Promise.race([
        tooltip.waitFor({ state: "visible", timeout: 10_000 }),
        banner.waitFor({ state: "visible", timeout: 10_000 }),
      ]);
    } catch {
      await screenshot(appPage, `debug-step-${i}`);
      console.log(`  No tooltip/banner after step ${i}, breaking`);
      break;
    }

    if (await banner.isVisible()) {
      await screenshot(appPage, `play-complete`);
      const text = await banner.textContent();
      expect(text).toContain("Guide Complete");
      console.log("  Guide complete!");
      break;
    }

    const header = (await tooltip.locator(".hegemon-tooltip-header").textContent()) || "";
    const body = (await tooltip.locator(".hegemon-tooltip-body").textContent()) || "";
    seenSteps.push({ header, body });
    console.log(`  ${header}: ${body}`);

    await screenshot(appPage, `play-${String(i + 7).padStart(2, "0")}-${header.replace(/\s+/g, "-").toLowerCase()}`);

    // Pause so you can see the tooltip
    await appPage.waitForTimeout(2000);

    // Click Done (for input steps) or Skip to advance
    const doneBtn = appPage.locator("#hegemon-done-step");
    const skipBtn = appPage.locator("#hegemon-skip-step");
    if (await doneBtn.isVisible()) {
      await doneBtn.click();
      await appPage.waitForTimeout(1500);
    } else if (await skipBtn.isVisible()) {
      await skipBtn.click();
      await appPage.waitForTimeout(1500);
    } else {
      break;
    }
  }

  // ── Verify key actions appeared in tooltips ──
  const allBodies = seenSteps.map((s) => s.body.toLowerCase());
  console.log("All tooltip bodies:", allBodies);

  expect(allBodies.some((b) => b.includes("low latency") || b.includes("reduced delay"))).toBe(true);
  expect(allBodies.some((b) => b.includes("enter words") || b.includes("blocked") || b.includes("type in"))).toBe(true);
  expect(allBodies.some((b) => b.includes("go live now"))).toBe(true);

  console.log(`Verified ${seenSteps.length} tooltip steps on /live-stream`);
});
