import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { describe, expect, it } from "vitest";
import { resolveSiteConfig } from "./site-env";

const execFileAsync = promisify(execFile);
const emitPagesAssetsScript = fileURLToPath(
  new URL("../../scripts/emit-pages-assets.mjs", import.meta.url),
);

describe("resolveSiteConfig", () => {
  it("defaults canonical URLs to the public Runsheet domain", () => {
    expect(resolveSiteConfig({}).url).toBe("https://runsheet.events");
  });

  it("strips trailing slashes so canonicals never double up", () => {
    expect(
      resolveSiteConfig({ PUBLIC_SITE_URL: "https://runsheet.events///" }).url,
    ).toBe("https://runsheet.events");
  });

  it("does not expose the deployment environment as an indexing switch", () => {
    for (const env of [
      {},
      { PUBLIC_SITE_ENV: "dev" },
      { PUBLIC_SITE_ENV: "prd" },
    ]) {
      expect(resolveSiteConfig(env)).not.toHaveProperty("indexable");
      expect(resolveSiteConfig(env)).not.toHaveProperty("env");
    }
  });

  it("resolves a valid public GTM container id", () => {
    expect(resolveSiteConfig({ PUBLIC_GTM_ID: "GTM-K5TTBCWB" }).gtmId).toBe(
      "GTM-K5TTBCWB",
    );
    expect(resolveSiteConfig({ PUBLIC_GTM_ID: "G-123456" }).gtmId).toBeNull();
    expect(resolveSiteConfig({}).gtmId).toBeNull();
  });

  it("keeps cookie consent disabled unless explicitly enabled", () => {
    expect(resolveSiteConfig({}).cookieConsentEnabled).toBe(false);
    expect(
      resolveSiteConfig({ PUBLIC_COOKIE_CONSENT_ENABLED: "false" })
        .cookieConsentEnabled,
    ).toBe(false);
    expect(
      resolveSiteConfig({ PUBLIC_COOKIE_CONSENT_ENABLED: "TRUE" })
        .cookieConsentEnabled,
    ).toBe(false);
    expect(
      resolveSiteConfig({ PUBLIC_COOKIE_CONSENT_ENABLED: "true" })
        .cookieConsentEnabled,
    ).toBe(true);
  });
});

describe("emit-pages-assets", () => {
  it("emits indexable Cloudflare assets without requiring a production env flag", async () => {
    const outDir = await mkdtemp(join(tmpdir(), "runsheet-web-assets-"));

    try {
      await execFileAsync("node", [emitPagesAssetsScript], {
        env: {
          ...process.env,
          WEB_OUTPUT_DIR: outDir,
        },
      });

      await expect(
        readFile(join(outDir, "_headers"), "utf8"),
      ).resolves.not.toContain("X-Robots-Tag");
      await expect(
        readFile(join(outDir, "robots.txt"), "utf8"),
      ).resolves.toContain("Allow: /");
      await expect(
        readFile(join(outDir, "robots.txt"), "utf8"),
      ).resolves.toContain("Sitemap: https://runsheet.events/sitemap.xml");
    } finally {
      await rm(outDir, { force: true, recursive: true });
    }
  });
});
