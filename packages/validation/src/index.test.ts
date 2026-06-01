import { describe, expect, it } from "vitest";
import {
  acceptWorkspaceInvitationInputSchema,
  createEventDateInputSchema,
  createEventInputSchema,
  customZodIssue,
  ERROR_CODES,
  emailSchema,
  getCustomIssueCode,
  isCustomIssue,
  isErrorCode,
  isReservedWorkspaceSlug,
  loginInputSchema,
  loginPasswordSchema,
  newPasswordSchema,
  resetPasswordInputSchema,
  toWorkspaceSlugBase,
  updateEventDateInputSchema,
  updateEventInputSchema,
  updateWorkspaceInputSchema,
  workspaceLocaleSchema,
  workspaceLocaleValues,
  workspaceSlugSchema,
  workspaceStartOfWeekSchema,
  workspaceStartOfWeekValues,
  z,
} from "./index";

describe("error codes", () => {
  it("recognizes canonical shared error codes", () => {
    expect(ERROR_CODES).toContain("EMAIL_ALREADY_IN_USE");
    expect(ERROR_CODES).toContain("PLAN_LIMIT_EXCEEDED");
    expect(isErrorCode("EMAIL_ALREADY_IN_USE")).toBe(true);
    expect(isErrorCode("PLAN_LIMIT_EXCEEDED")).toBe(true);
    expect(isErrorCode("NOPE")).toBe(false);
  });
});

describe("customZodIssue", () => {
  it("creates a typed custom issue with code, path, and params", () => {
    const issue = customZodIssue("SLUG_TAKEN", ["slug"], {
      source: "workspace",
    });

    expect(issue).toMatchObject({
      code: "custom",
      path: ["slug"],
      params: {
        code: "SLUG_TAKEN",
        source: "workspace",
      },
    });
    expect(isCustomIssue(issue)).toBe(true);
    expect(getCustomIssueCode(issue)).toBe("SLUG_TAKEN");
  });

  it("can be added from a Zod refinement and read from the resulting issue", () => {
    const schema = z.object({
      slug: z.string().superRefine((_value, ctx) => {
        ctx.addIssue(customZodIssue("SLUG_RESERVED"));
      }),
    });

    const result = schema.safeParse({ slug: "api" });

    expect(result.success).toBe(false);
    expect(getCustomIssueCode(result.error?.issues[0])).toBe("SLUG_RESERVED");
  });
});

describe("isReservedWorkspaceSlug", () => {
  it("rejects reserved slugs case-insensitively and with surrounding whitespace", () => {
    expect(isReservedWorkspaceSlug("Sign-In")).toBe(true);
    expect(isReservedWorkspaceSlug("API")).toBe(true);
    expect(isReservedWorkspaceSlug("  WORKSPACES  ")).toBe(true);
  });

  it("accepts ordinary workspace slugs", () => {
    expect(isReservedWorkspaceSlug("acme")).toBe(false);
    expect(isReservedWorkspaceSlug("vivid-events")).toBe(false);
  });

  it("does not absorb reserved-slug checking into the slug regex", () => {
    // Schema rejects the regex shape but does not flag reserved values — the
    // resolver does the reserved check after schema parsing so the API can
    // emit SLUG_RESERVED distinctly from INVALID_INPUT.
    expect(workspaceSlugSchema.safeParse("sign-in").success).toBe(true);
    expect(workspaceSlugSchema.safeParse("invalid_slug").success).toBe(false);
  });
});

describe("toWorkspaceSlugBase", () => {
  it("derives URL-safe workspace slugs from display names", () => {
    expect(toWorkspaceSlugBase("Brightline Events")).toBe("brightline-events");
    expect(toWorkspaceSlugBase("Café && Crew")).toBe("cafe-crew");
  });
});

describe("emailSchema", () => {
  it("trims and lowercases email addresses", () => {
    expect(emailSchema.parse("  Alex@Example.COM  ")).toBe("alex@example.com");
  });
});

describe("workspace preference schemas", () => {
  it("exports the curated workspace locale allowlist", () => {
    expect(workspaceLocaleValues).toEqual(["en-US", "en-GB", "nl-NL"]);
    expect(workspaceLocaleSchema.safeParse("nl-NL").success).toBe(true);
  });

  it("exports the workspace start-of-week values", () => {
    expect(workspaceStartOfWeekValues).toEqual(["sunday", "monday"]);
    expect(workspaceStartOfWeekSchema.safeParse("monday").success).toBe(true);
  });

  it("accepts each workspace preference field as an update on its own", () => {
    expect(
      updateWorkspaceInputSchema.parse({
        defaultTimezone: " Europe/Amsterdam ",
      }),
    ).toEqual({ defaultTimezone: "Europe/Amsterdam" });
    expect(
      updateWorkspaceInputSchema.parse({ defaultLocale: "nl-NL" }),
    ).toEqual({ defaultLocale: "nl-NL" });
    expect(updateWorkspaceInputSchema.parse({ startOfWeek: "MONDAY" })).toEqual(
      { startOfWeek: "monday" },
    );
  });

  it("accepts explicit null as a supplied clearing value", () => {
    expect(
      updateWorkspaceInputSchema.parse({
        defaultTimezone: null,
        defaultLocale: null,
        startOfWeek: null,
      }),
    ).toEqual({
      defaultTimezone: null,
      defaultLocale: null,
      startOfWeek: null,
    });
  });

  it("rejects an empty workspace update", () => {
    const result = updateWorkspaceInputSchema.safeParse({});
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe(
      "Provide at least one field to update",
    );
  });

  it("rejects unsupported locale and start-of-week values with field paths", () => {
    const locale = updateWorkspaceInputSchema.safeParse({
      defaultLocale: "xx-ZZ",
    });
    expect(locale.success).toBe(false);
    expect(locale.error?.issues[0]?.path).toEqual(["defaultLocale"]);

    const startOfWeek = updateWorkspaceInputSchema.safeParse({
      startOfWeek: "FRIDAY",
    });
    expect(startOfWeek.success).toBe(false);
    expect(startOfWeek.error?.issues[0]?.path).toEqual(["startOfWeek"]);
  });

  it("coerces empty workspace timezones to null and limits length", () => {
    expect(
      updateWorkspaceInputSchema.parse({ defaultTimezone: "   " }),
    ).toEqual({ defaultTimezone: null });
    expect(
      updateWorkspaceInputSchema.safeParse({
        defaultTimezone: "A".repeat(65),
      }).success,
    ).toBe(false);
  });
});

describe("event schemas", () => {
  it("parses event create and update inputs", () => {
    expect(
      createEventInputSchema.parse({
        name: " Launch Night ",
        description: " Internal ",
        location: " Amsterdam ",
        timezone: " Europe/Amsterdam ",
        slug: "launch-night",
        dates: [
          {
            startsAt: "2026-05-24T10:00:00.000Z",
            endsAt: "2026-05-24T12:00:00.000Z",
            name: "Show day",
            isShowDay: true,
          },
        ],
        guestlists: [{ name: "Guests" }],
      }),
    ).toMatchObject({
      name: "Launch Night",
      description: "Internal",
      location: "Amsterdam",
      timezone: "Europe/Amsterdam",
      slug: "launch-night",
      dates: [{ name: "Show day", isShowDay: true }],
      guestlists: [{ name: "Guests" }],
    });

    expect(updateEventInputSchema.parse({ location: null })).toEqual({
      location: null,
    });
  });

  it("rejects invalid event create and update inputs", () => {
    expect(
      createEventInputSchema.safeParse({
        name: "",
        timezone: "Europe/Amsterdam",
        dates: [
          {
            startsAt: "2026-05-24T10:00:00.000Z",
            endsAt: "2026-05-24T12:00:00.000Z",
            isShowDay: true,
          },
        ],
        guestlists: [{ name: "Guests" }],
      }).success,
    ).toBe(false);
    expect(updateEventInputSchema.safeParse({}).success).toBe(false);
    expect(
      updateEventInputSchema.safeParse({ slug: "-bad-slug" }).success,
    ).toBe(false);
  });
});

describe("event date schemas", () => {
  it("parses create and update date windows", () => {
    const startsAt = "2026-05-24T10:00:00.000Z";
    const endsAt = "2026-05-24T12:00:00.000Z";

    expect(
      createEventDateInputSchema.parse({
        startsAt,
        endsAt,
        name: " Show day ",
        isShowDay: true,
      }),
    ).toMatchObject({
      startsAt: new Date(startsAt),
      endsAt: new Date(endsAt),
      name: "Show day",
      isShowDay: true,
    });

    expect(updateEventDateInputSchema.parse({ startsAt })).toEqual({
      startsAt: new Date(startsAt),
    });
  });

  it("rejects invalid, null, and empty event date updates", () => {
    expect(
      createEventDateInputSchema.safeParse({
        startsAt: "2026-05-24T12:00:00.000Z",
        endsAt: "2026-05-24T10:00:00.000Z",
      }).success,
    ).toBe(false);
    expect(
      updateEventDateInputSchema.safeParse({ startsAt: null }).success,
    ).toBe(false);
    expect(updateEventDateInputSchema.safeParse({ endsAt: null }).success).toBe(
      false,
    );
    expect(updateEventDateInputSchema.safeParse({}).success).toBe(false);
  });
});

describe("acceptWorkspaceInvitationInputSchema", () => {
  it("rejects an empty token", () => {
    expect(
      acceptWorkspaceInvitationInputSchema.safeParse({ token: "" }).success,
    ).toBe(false);
  });

  it("rejects a missing token", () => {
    expect(acceptWorkspaceInvitationInputSchema.safeParse({}).success).toBe(
      false,
    );
  });

  it("accepts exact 24-character base64url tokens", () => {
    expect(
      acceptWorkspaceInvitationInputSchema.safeParse({
        token: "A".repeat(24),
      }).success,
    ).toBe(true);
  });

  it("rejects malformed or non-24-character tokens", () => {
    expect(
      acceptWorkspaceInvitationInputSchema.safeParse({
        token: "A".repeat(23),
      }).success,
    ).toBe(false);
    expect(
      acceptWorkspaceInvitationInputSchema.safeParse({
        token: "A".repeat(25),
      }).success,
    ).toBe(false);
    expect(
      acceptWorkspaceInvitationInputSchema.safeParse({
        token: `${"A".repeat(23)}+`,
      }).success,
    ).toBe(false);
  });
});

describe("resetPasswordInputSchema", () => {
  const validInput = {
    token: "A".repeat(24),
    newPassword: "Password123",
  };

  it("accepts exact 24-character base64url tokens", () => {
    expect(resetPasswordInputSchema.safeParse(validInput).success).toBe(true);
  });

  it("rejects malformed or non-24-character tokens", () => {
    expect(
      resetPasswordInputSchema.safeParse({
        ...validInput,
        token: "A".repeat(23),
      }).success,
    ).toBe(false);
    expect(
      resetPasswordInputSchema.safeParse({
        ...validInput,
        token: "A".repeat(25),
      }).success,
    ).toBe(false);
    expect(
      resetPasswordInputSchema.safeParse({
        ...validInput,
        token: `${"A".repeat(23)}+`,
      }).success,
    ).toBe(false);
  });
});

describe("newPasswordSchema", () => {
  it("accepts passwords with 8 to 128 characters, a letter, and a digit", () => {
    expect(newPasswordSchema.safeParse("abc12345").success).toBe(true);
    expect(newPasswordSchema.safeParse(`A1${"x".repeat(126)}`).success).toBe(
      true,
    );
  });

  it.each([
    ["too short", "abc1234"],
    ["too long", `A1${"x".repeat(127)}`],
    ["no letter", "12345678"],
    ["no digit", "abcdefgh"],
    ["whitespace only", "        "],
  ])("rejects %s passwords", (_case, value) => {
    expect(newPasswordSchema.safeParse(value).success).toBe(false);
  });
});

describe("loginPasswordSchema", () => {
  it("accepts any non-empty current password without applying new-password strength", () => {
    expect(loginPasswordSchema.safeParse("legacy").success).toBe(true);
    expect(loginPasswordSchema.safeParse("1234567").success).toBe(true);
  });

  it("rejects empty current passwords", () => {
    expect(loginPasswordSchema.safeParse("").success).toBe(false);
  });
});

describe("loginInputSchema", () => {
  it("normalizes email and preserves weak-but-non-empty passwords for credential verification", () => {
    expect(
      loginInputSchema.parse({
        email: "  Alex@Example.COM  ",
        password: "legacy",
      }),
    ).toEqual({
      email: "alex@example.com",
      password: "legacy",
    });
  });
});
