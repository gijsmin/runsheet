import { describe, expect, it } from "vitest";
import { eventHeaderConfigSchema } from "./block-configs";

const FILE_ID = "4d3c2b1a-0f9e-4d8c-8b6a-5e4d3c2b1a09";

describe("eventHeaderConfigSchema", () => {
  it("accepts the compact legacy config", () => {
    expect(eventHeaderConfigSchema.parse({ showVenue: true })).toMatchObject({
      mode: "eventHeader",
      showLocation: true,
      showDateRange: true,
    });
    expect(eventHeaderConfigSchema.parse({ mode: "styled" })).toMatchObject({
      mode: "eventHeader",
    });
  });

  it("accepts banner media and normalizes short hex colors", () => {
    const parsed = eventHeaderConfigSchema.parse({
      bannerImage: {
        fileId: FILE_ID,
        alt: "Main entrance",
        objectFit: "contain",
        position: "top",
      },
      backgroundColor: "#fff",
      textColor: "#123abc",
    });

    expect(parsed.mode).toBe("banner");
    expect(parsed.bannerImage).toMatchObject({
      fileId: FILE_ID,
      alt: "Main entrance",
      objectFit: "contain",
      position: "top",
    });
    expect(parsed.backgroundColor).toBe("#FFFFFF");
    expect(parsed.textColor).toBe("#123ABC");
  });

  it("rejects removed logo-mark config", () => {
    expect(eventHeaderConfigSchema.safeParse({ showLogo: false }).success).toBe(
      false,
    );
  });

  it("rejects raw image URLs and unsafe CSS colors", () => {
    expect(
      eventHeaderConfigSchema.safeParse({
        bannerImage: { url: "https://example.test/banner.jpg" },
      }).success,
    ).toBe(false);
    expect(
      eventHeaderConfigSchema.safeParse({
        bannerImage: { fileId: "https://example.test/banner.jpg" },
      }).success,
    ).toBe(false);
    expect(
      eventHeaderConfigSchema.safeParse({
        backgroundColor: "url(javascript:alert(1))",
      }).success,
    ).toBe(false);
    expect(
      eventHeaderConfigSchema.safeParse({ textColor: "var(--tpl-text)" })
        .success,
    ).toBe(false);
  });
});
