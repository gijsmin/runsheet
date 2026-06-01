import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { TEMPLATE_KEYS } from "../registry";

const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, "..", "..", "dist-emails");

const DESKTOP_VIEWPORT = { width: 672, height: 1200 } as const;
const MOBILE_VIEWPORT = { width: 375, height: 1200 } as const;

const screenshot = async (
  browser: Awaited<ReturnType<typeof chromium.launch>>,
  templateKey: string,
) => {
  const html = await readFile(join(outDir, `${templateKey}.html`), "utf8");
  for (const [label, viewport] of [
    ["desktop", DESKTOP_VIEWPORT] as const,
    ["mobile", MOBILE_VIEWPORT] as const,
  ]) {
    const context = await browser.newContext({ viewport });
    const page = await context.newPage();
    await page.setContent(html, { waitUntil: "load" });
    const file = join(outDir, `${templateKey}.${label}.png`);
    await page.screenshot({ path: file, fullPage: true });
    await context.close();
  }
};

const main = async () => {
  const browser = await chromium.launch();
  try {
    for (const templateKey of TEMPLATE_KEYS) {
      await screenshot(browser, templateKey);
    }
  } finally {
    await browser.close();
  }
};

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
