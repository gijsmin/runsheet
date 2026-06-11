// Capture desktop + mobile screenshots of the static AttendeeDetailPage story
// for side-by-side comparison against the approved references in
// docs/designs/attendees/detail/.
//
// Usage (Storybook must be running on :6006):
//   pnpm --filter @runsheet/dashboard storybook        # in one terminal
//   node apps/dashboard/scripts/capture-attendee-detail-screenshots.mjs
//
// Output: apps/dashboard/.screenshots/attendee-detail/*.png
// Override the Storybook origin with STORYBOOK_URL if needed.
import { mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, "..", ".screenshots", "attendee-detail");
const baseUrl = process.env.STORYBOOK_URL ?? "http://localhost:6006";

const STORY_ID = "dashboard-attendees-attendeedetailpage";

// Desktop reference is 3084×2518 px ⇒ 1542×1259 CSS @2x (clipped to viewport).
// Mobile reference is 780×4200 px ⇒ 390 CSS wide @2x, full scroll height.
const SHOTS = [
  {
    label: "desktop",
    story: "desktop",
    width: 1542,
    height: 1259,
    dpr: 2,
    fullPage: false,
  },
  {
    label: "mobile",
    story: "mobile",
    width: 390,
    height: 844,
    dpr: 2,
    fullPage: true,
  },
  // Extra tab states (desktop) for review of the non-overview panels.
  { label: "items", story: "items-tab", width: 1542, height: 1259, dpr: 2 },
  { label: "notes", story: "notes-tab", width: 1542, height: 1259, dpr: 2 },
  { label: "history", story: "history-tab", width: 1542, height: 1259, dpr: 2 },
];

const iframeUrl = (story) =>
  `${baseUrl}/iframe.html?id=${STORY_ID}--${story}&viewMode=story`;

const main = async () => {
  await mkdir(outDir, { recursive: true });
  const browser = await chromium.launch();
  try {
    for (const shot of SHOTS) {
      const context = await browser.newContext({
        viewport: { width: shot.width, height: shot.height },
        deviceScaleFactor: shot.dpr,
      });
      const page = await context.newPage();
      await page.goto(iframeUrl(shot.story), { waitUntil: "networkidle" });
      // Let webfonts + layout settle before capturing.
      await page.waitForTimeout(500);
      if (shot.fullPage) {
        // Size the viewport to the full content height so the sticky bottom
        // action bar rests at the page bottom (a plain fullPage screenshot
        // freezes sticky elements at the first-viewport position).
        const contentHeight = await page.evaluate(
          () => document.documentElement.scrollHeight,
        );
        await page.setViewportSize({ width: shot.width, height: contentHeight });
        await page.waitForTimeout(300);
      }
      const file = join(outDir, `attendee-detail.${shot.label}.png`);
      await page.screenshot({ path: file });
      console.log(`✓ ${shot.label.padEnd(8)} → ${file}`);
      await context.close();
    }
  } finally {
    await browser.close();
  }
};

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
