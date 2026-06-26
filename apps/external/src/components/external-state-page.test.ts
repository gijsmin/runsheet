import { describe, expect, it } from "vitest";
import {
  EXTERNAL_STATE_COPY,
  type ExternalStateVariant,
} from "./external-state-page";
import { POWERED_BY_RUNSHEET } from "./powered-by-runsheet";

const VARIANTS: ExternalStateVariant[] = [
  "unavailable",
  "not_published",
  "rate_limited",
  "not_found",
];

// Read the external-surface sources as raw strings (vite-native, no node:fs —
// the app tsconfig ships only `vite/client` types). Keyed by resolved path.
const SOURCES = import.meta.glob(
  [
    "./external-state-page.tsx",
    "./powered-by-runsheet.tsx",
    "../pages/briefing-page.tsx",
    "../pages/briefing-states.ts",
    "../routes/index.tsx",
    "../app/router.tsx",
  ],
  { query: "?raw", import: "default", eager: true },
) as Record<string, string>;

describe("EXTERNAL_STATE_COPY", () => {
  it("provides a status, title, description and icon for every variant", () => {
    for (const variant of VARIANTS) {
      const copy = EXTERNAL_STATE_COPY[variant];
      expect(copy.status).toBeTruthy();
      expect(copy.title).toBeTruthy();
      expect(copy.description).toBeTruthy();
      expect(copy.Icon).toBeDefined();
    }
  });

  it("matches the design copy exactly", () => {
    expect(EXTERNAL_STATE_COPY.unavailable).toMatchObject({
      status: "LINK UNAVAILABLE",
      title: "We couldn’t open this page.",
      description:
        "The link may be incorrect or no longer valid. Check the address, or contact the organiser.",
    });
    expect(EXTERNAL_STATE_COPY.not_published).toMatchObject({
      status: "NOT PUBLISHED",
      title: "This briefing isn’t available yet.",
      description:
        "The organiser has not published this briefing yet. Please check back later.",
    });
    expect(EXTERNAL_STATE_COPY.rate_limited).toMatchObject({
      status: "TOO MANY REQUESTS",
      title: "Please try again in a moment.",
      description:
        "Too many attempts were made in a short time. Wait a moment, then open the link again.",
    });
    expect(EXTERNAL_STATE_COPY.not_found).toMatchObject({
      status: "ERROR 404",
      title: "We couldn’t find that page.",
      description: "Check the address, or contact the organiser.",
    });
  });

  it("uses uppercase status eyebrows (not colour alone to identify the state)", () => {
    for (const variant of VARIANTS) {
      const { status } = EXTERNAL_STATE_COPY[variant];
      expect(status).toBe(status.toUpperCase());
    }
  });

  it("gives no enumeration signal for the unavailable variant", () => {
    expect(EXTERNAL_STATE_COPY.unavailable.description).not.toMatch(
      /invalid key|gated|declined|expired|not found/i,
    );
  });
});

describe("Powered by Runsheet footer", () => {
  it("is spelled exactly 'Powered by Runsheet'", () => {
    expect(POWERED_BY_RUNSHEET).toBe("Powered by Runsheet");
  });
});

describe("external state surfaces stay chrome-free", () => {
  it("reads every external-surface source", () => {
    expect(Object.keys(SOURCES)).toHaveLength(6);
  });

  it("never import dashboard / auth chrome", () => {
    for (const source of Object.values(SOURCES)) {
      expect(source).not.toMatch(/apps\/dashboard|@runsheet\/dashboard/);
    }
  });

  it("never use dangerouslySetInnerHTML", () => {
    for (const source of Object.values(SOURCES)) {
      expect(source).not.toContain("dangerouslySetInnerHTML");
    }
  });

  it("routes the unknown-route (404) state to the not_found variant", () => {
    const router = Object.entries(SOURCES).find(([path]) =>
      path.endsWith("router.tsx"),
    )?.[1];
    expect(router).toContain('variant="not_found"');
  });
});
