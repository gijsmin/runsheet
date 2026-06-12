import { describe, expect, it } from "vitest";
import { COOKIE_CONSENT_STORAGE_KEY } from "./cookie-consent";
import {
  buildGoogleTagManagerSrc,
  createGoogleTagManagerBootstrapScript,
  isValidGoogleTagManagerId,
  loadGoogleTagManager,
  pushMarketingEvent,
} from "./gtm";

type FakeScript = {
  async: boolean;
  id: string;
  src: string;
};

function createRuntime() {
  const scripts = new Map<string, FakeScript>();
  const appended: FakeScript[] = [];
  const runtime = {
    window: {} as { dataLayer?: unknown[] },
    document: {
      createElement(tagName: string) {
        if (tagName !== "script") {
          throw new Error(`unexpected tag ${tagName}`);
        }
        return { async: false, id: "", src: "" };
      },
      getElementById(id: string) {
        return scripts.get(id) ?? null;
      },
      head: {
        appendChild(script: FakeScript) {
          scripts.set(script.id, script);
          appended.push(script);
        },
      },
    },
  };
  return { appended, runtime };
}

describe("Google Tag Manager helpers", () => {
  it("validates and builds GTM script URLs", () => {
    expect(isValidGoogleTagManagerId("GTM-K5TTBCWB")).toBe(true);
    expect(isValidGoogleTagManagerId("G-123456")).toBe(false);
    expect(isValidGoogleTagManagerId("GTM-")).toBe(false);

    expect(buildGoogleTagManagerSrc("GTM-K5TTBCWB")).toBe(
      "https://www.googletagmanager.com/gtm.js?id=GTM-K5TTBCWB",
    );
    expect(buildGoogleTagManagerSrc("nope")).toBeNull();
  });

  it("injects GTM once and initializes the data layer", () => {
    const { appended, runtime } = createRuntime();

    expect(loadGoogleTagManager("GTM-K5TTBCWB", runtime)).toBe(true);
    expect(loadGoogleTagManager("GTM-K5TTBCWB", runtime)).toBe(false);

    expect(appended).toHaveLength(1);
    expect(appended[0]).toMatchObject({
      async: true,
      id: "runsheet-gtm-script",
      src: "https://www.googletagmanager.com/gtm.js?id=GTM-K5TTBCWB",
    });
    expect(runtime.window.dataLayer).toHaveLength(1);
    expect(runtime.window.dataLayer?.[0]).toMatchObject({ event: "gtm.js" });
  });

  it("does not inject invalid or missing GTM IDs", () => {
    const { appended, runtime } = createRuntime();

    expect(loadGoogleTagManager(null, runtime)).toBe(false);
    expect(loadGoogleTagManager("G-123456", runtime)).toBe(false);

    expect(appended).toHaveLength(0);
    expect(runtime.window.dataLayer).toBeUndefined();
  });

  it("pushes anonymous marketing events only when the data layer exists", () => {
    const { runtime } = createRuntime();

    expect(pushMarketingEvent("early_access_click", runtime)).toBe(false);

    runtime.window.dataLayer = [];
    expect(pushMarketingEvent("early_access_click", runtime)).toBe(true);
    expect(runtime.window.dataLayer).toEqual([{ event: "early_access_click" }]);
  });

  it("builds a bootstrap script that only honors raw accepted consent when enabled", () => {
    const script = createGoogleTagManagerBootstrapScript("GTM-K5TTBCWB", {
      cookieConsentEnabled: true,
    });

    expect(script).toContain(COOKIE_CONSENT_STORAGE_KEY);
    expect(script).toContain('raw!=="accepted"');
    expect(script).not.toContain("JSON.parse");
    expect(script).not.toContain("version");
  });

  it("builds a bootstrap script that skips localStorage when consent is disabled", () => {
    const script = createGoogleTagManagerBootstrapScript("GTM-K5TTBCWB", {
      cookieConsentEnabled: false,
    });

    expect(script).not.toContain(COOKIE_CONSENT_STORAGE_KEY);
    expect(script).not.toContain("localStorage");
    expect(script).toContain("googletagmanager.com/gtm.js");
  });
});
