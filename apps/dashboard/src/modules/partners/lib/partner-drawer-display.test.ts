import { describe, expect, it } from "vitest";
import {
  buildPartnerActivityActorOptions,
  formatPartnerLastUpdated,
  formatPartnerWebsiteDisplay,
  getPartnerContactInitials,
  optionalPartnerFieldLabel,
} from "@/modules/partners/lib/partner-drawer-display";

const t = (key: string, vars?: Record<string, number | string>): string => {
  if (key === "partners.fields.optional") return "optional";
  if (key === "partners.table.lastUpdatedNow") return "now";
  if (key === "partners.table.lastUpdatedHoursOne") return "1h";
  if (key === "partners.table.lastUpdatedHours") return `${vars?.count}h`;
  if (key === "partners.table.lastUpdatedYesterday") return "yesterday";
  if (key === "partners.table.lastUpdatedDays") return `${vars?.count}d`;
  return key;
};

describe("formatPartnerWebsiteDisplay", () => {
  it("strips protocol, leading www, and a trailing slash", () => {
    expect(formatPartnerWebsiteDisplay("https://www.northstar.com/")).toBe(
      "northstar.com",
    );
  });

  it("preserves path text used by the drawer", () => {
    expect(formatPartnerWebsiteDisplay("https://www.northstar.com/about")).toBe(
      "northstar.com/about",
    );
  });
});

describe("getPartnerContactInitials", () => {
  it("uses the first two non-empty name parts", () => {
    expect(getPartnerContactInitials("Mara Lind")).toBe("ML");
    expect(getPartnerContactInitials("  Mara   van Lind  ")).toBe("MV");
  });

  it("falls back to P for blank names", () => {
    expect(getPartnerContactInitials("   ")).toBe("P");
  });
});

describe("formatPartnerLastUpdated", () => {
  it("maps relative descriptions through translation keys", () => {
    expect(
      formatPartnerLastUpdated("2026-05-30T11:30:00.000Z", t, {
        now: new Date("2026-05-30T12:00:00.000Z"),
      }),
    ).toBe("now");
    expect(
      formatPartnerLastUpdated("2026-05-30T09:00:00.000Z", t, {
        now: new Date("2026-05-30T12:00:00.000Z"),
      }),
    ).toBe("3h");
  });

  it("returns absolute labels without translation", () => {
    expect(
      formatPartnerLastUpdated("2026-05-01T12:00:00.000Z", t, {
        now: new Date("2026-05-30T12:00:00.000Z"),
      }),
    ).toBe("May 1");
  });
});

describe("optionalPartnerFieldLabel", () => {
  it("appends the localized optional marker", () => {
    expect(optionalPartnerFieldLabel("Website", t)).toBe("Website (optional)");
  });
});

describe("buildPartnerActivityActorOptions", () => {
  it("uses labeled actor users and ignores incomplete rows", () => {
    const actors = buildPartnerActivityActorOptions([
      { actorUserId: "user_1", actorLabel: "Mara Lind" },
      { actorUserId: "user_2", actorLabel: null },
      { actorUserId: null, actorLabel: "Unknown" },
      { actorUserId: "user_1", actorLabel: "Mara L." },
    ]);

    expect(Array.from(actors.entries())).toEqual([
      ["user_1", { id: "user_1", label: "Mara L.", membershipId: null }],
    ]);
  });
});
