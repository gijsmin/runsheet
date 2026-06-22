import { describe, expect, it, vi } from "vitest";
import { AppError, type AppErrorCode } from "@/lib/app-error";
import type { GuestlistRecord } from "@/modules/guestlists/api/use-guestlists";
import {
  applyGuestlistErrorsToForm,
  draftFromGuestlist,
  draftToCreateInput,
  draftToUpdateInput,
  emptyGuestlistDraft,
  type GuestlistDraft,
  guestlistDraftResolver,
  mapGuestlistError,
  validateGuestlistDraft,
} from "@/modules/guestlists/lib/guestlist-detail-form";

const t = ((key: string) => key) as ReturnType<
  typeof import("@runsheet/i18n").useTranslation
>;

const baseDraft = (
  overrides: Partial<GuestlistDraft> = {},
): GuestlistDraft => ({
  ...emptyGuestlistDraft(),
  name: "VIPs",
  codePrefix: "VIP",
  slug: "vips",
  ...overrides,
});

describe("emptyGuestlistDraft", () => {
  it("returns a draft with empty text values and the default palette color", () => {
    const draft = emptyGuestlistDraft();
    expect(draft.name).toBe("");
    expect(draft.slug).toBe("");
    expect(draft.codePrefix).toBe("");
    expect(draft.description).toBe("");
    expect(draft.color).toMatch(/^#/);
    expect(draft.briefingTemplateId).toBeNull();
  });
});

describe("draftFromGuestlist", () => {
  it("maps record fields to draft, defaulting description to empty string", () => {
    const draft = draftFromGuestlist({
      id: "g_1",
      name: "Top tier",
      slug: "top",
      codePrefix: "TOP",
      description: null,
      color: "#abcdef",
      status: "ACTIVE",
    } as unknown as GuestlistRecord);
    expect(draft).toEqual({
      name: "Top tier",
      slug: "top",
      codePrefix: "TOP",
      description: "",
      color: "#abcdef",
      briefingTemplateId: null,
    });
  });

  it("preserves the briefing template id through create/update inputs", () => {
    const draft = draftFromGuestlist({
      id: "g_3",
      name: "Crew",
      slug: "crew",
      codePrefix: "CRW",
      description: null,
      color: "#abcdef",
      status: "ACTIVE",
      briefingTemplateId: "tpl_1",
    } as unknown as GuestlistRecord);
    expect(draft.briefingTemplateId).toBe("tpl_1");
    expect(draftToCreateInput(draft).briefingTemplateId).toBe("tpl_1");
    expect(draftToUpdateInput(draft).briefingTemplateId).toBe("tpl_1");
    expect(
      draftToUpdateInput({ ...draft, briefingTemplateId: null })
        .briefingTemplateId,
    ).toBeNull();
  });

  it("falls back to the palette default when color is null", () => {
    const draft = draftFromGuestlist({
      id: "g_2",
      name: "n",
      slug: "n",
      codePrefix: "N",
      description: "desc",
      color: null,
    } as unknown as GuestlistRecord);
    expect(draft.color).toMatch(/^#/);
    expect(draft.description).toBe("desc");
  });
});

describe("draftToCreateInput", () => {
  it("trims and forwards required fields, omitting slug/codePrefix when blank", () => {
    const input = draftToCreateInput(
      baseDraft({ slug: "  ", codePrefix: "   ", description: "  notes  " }),
    );
    expect(input.name).toBe("VIPs");
    expect(input.description).toBe("notes");
    expect("slug" in input).toBe(false);
    expect("codePrefix" in input).toBe(false);
  });

  it("includes slug and codePrefix when provided", () => {
    const input = draftToCreateInput(baseDraft());
    expect(input.slug).toBe("vips");
    expect(input.codePrefix).toBe("VIP");
  });
});

describe("draftToUpdateInput", () => {
  it("always includes slug and codePrefix (trimmed)", () => {
    const input = draftToUpdateInput(baseDraft({ slug: "  vips  " }));
    expect(input.slug).toBe("vips");
    expect(input.codePrefix).toBe("VIP");
  });

  it("normalizes an empty description to null", () => {
    expect(
      draftToUpdateInput(baseDraft({ description: "  " })).description,
    ).toBeNull();
  });

  it("forwards the color value verbatim", () => {
    const input = draftToUpdateInput(baseDraft({ color: "#abcdef" }));
    expect(input.color).toBe("#abcdef");
  });
});

describe("guestlist record round-trip", () => {
  it("draftFromGuestlist → draftToUpdateInput preserves identifiable fields", () => {
    const record = {
      id: "g_round",
      name: "Round",
      slug: "round",
      codePrefix: "RND",
      description: "desc",
      color: "#5E6AD2",
    } as unknown as GuestlistRecord;
    const draft = draftFromGuestlist(record);
    const input = draftToUpdateInput(draft);
    expect(input.name).toBe("Round");
    expect(input.slug).toBe("round");
    expect(input.codePrefix).toBe("RND");
    expect(input.description).toBe("desc");
    expect(input.color).toBe("#5E6AD2");
  });
});

describe("validateGuestlistDraft", () => {
  it("flags a missing name", () => {
    const errors = validateGuestlistDraft(baseDraft({ name: "   " }), t);
    expect(errors.name).toBe("guestlists.errors.nameRequired");
  });

  it("flags a missing code prefix", () => {
    const errors = validateGuestlistDraft(baseDraft({ codePrefix: "" }), t);
    expect(errors.codePrefix).toBe("guestlists.errors.prefixRequired");
  });

  it("flags a prefix shorter than 3 characters", () => {
    const errors = validateGuestlistDraft(baseDraft({ codePrefix: "AB" }), t);
    expect(errors.codePrefix).toBe("guestlists.errors.prefixLength");
  });

  it("flags a prefix longer than 3 characters", () => {
    const errors = validateGuestlistDraft(baseDraft({ codePrefix: "ABCD" }), t);
    expect(errors.codePrefix).toBe("guestlists.errors.prefixLength");
  });

  it("accepts an exact 3-char A-Z0-9 prefix", () => {
    const errors = validateGuestlistDraft(baseDraft({ codePrefix: "VIP" }), t);
    expect(errors.codePrefix).toBeUndefined();
  });

  it("flags a 3-char prefix with invalid characters", () => {
    const errors = validateGuestlistDraft(baseDraft({ codePrefix: "vi-" }), t);
    expect(errors.codePrefix).toBe("guestlists.errors.prefixInvalid");
  });

  it("flags an invalid slug format", () => {
    const errors = validateGuestlistDraft(baseDraft({ slug: "BAD SLUG!" }), t);
    expect(errors.slug).toBe("guestlists.errors.slugInvalid");
  });

  it("does not flag empty slugs (server will generate)", () => {
    const errors = validateGuestlistDraft(baseDraft({ slug: "" }), t);
    expect(errors.slug).toBeUndefined();
  });
});

describe("mapGuestlistError", () => {
  const appError = (code: AppErrorCode, path?: string[]) =>
    new AppError({ code, message: code, path });

  it("maps INVALID_INPUT.name to a duplicate-name error", () => {
    expect(mapGuestlistError(appError("INVALID_INPUT", ["name"]), t)).toEqual({
      name: "guestlists.errors.duplicateGuestlistName",
    });
  });

  it("maps SLUG_TAKEN to a slug-duplicate error", () => {
    expect(mapGuestlistError(appError("SLUG_TAKEN"), t)).toEqual({
      slug: "guestlists.errors.slugDuplicate",
    });
  });

  it("maps INVALID_INPUT.codePrefix to a duplicate-prefix error", () => {
    expect(
      mapGuestlistError(appError("INVALID_INPUT", ["codePrefix"]), t),
    ).toEqual({ codePrefix: "guestlists.errors.prefixDuplicate" });
  });

  it("falls back to a generic form error for unknown codes", () => {
    expect(mapGuestlistError(new Error("nope"), t)).toEqual({
      form: "guestlists.errors.unknown",
    });
  });
});

describe("guestlistDraftResolver", () => {
  it("returns values and empty errors for a valid draft", async () => {
    const resolver = guestlistDraftResolver(t);
    const draft = baseDraft();
    const result = await resolver(draft, undefined, {
      fields: {},
      shouldUseNativeValidation: false,
    });
    expect(result.values).toEqual(draft);
    expect(result.errors).toEqual({});
  });

  it("converts validator output into RHF errors keyed by field name", async () => {
    const resolver = guestlistDraftResolver(t);
    const result = await resolver(
      baseDraft({ name: "", codePrefix: "", slug: "BAD!" }),
      undefined,
      { fields: {}, shouldUseNativeValidation: false },
    );
    expect(result.values).toEqual({});
    expect(result.errors.name).toEqual({
      type: "manual",
      message: "guestlists.errors.nameRequired",
    });
    expect(result.errors.codePrefix).toEqual({
      type: "manual",
      message: "guestlists.errors.prefixRequired",
    });
    expect(result.errors.slug).toEqual({
      type: "manual",
      message: "guestlists.errors.slugInvalid",
    });
  });
});

describe("applyGuestlistErrorsToForm", () => {
  it("forwards per-field errors as server errors", () => {
    const setError = vi.fn();
    applyGuestlistErrorsToForm(
      {
        setError,
      } as unknown as Parameters<typeof applyGuestlistErrorsToForm>[0],
      { name: "n", slug: "s", codePrefix: "cp" },
    );
    expect(setError).toHaveBeenCalledWith("name", {
      type: "server",
      message: "n",
    });
    expect(setError).toHaveBeenCalledWith("slug", {
      type: "server",
      message: "s",
    });
    expect(setError).toHaveBeenCalledWith("codePrefix", {
      type: "server",
      message: "cp",
    });
  });

  it("forwards form errors to the root key", () => {
    const setError = vi.fn();
    applyGuestlistErrorsToForm(
      {
        setError,
      } as unknown as Parameters<typeof applyGuestlistErrorsToForm>[0],
      { form: "form-msg" },
    );
    expect(setError).toHaveBeenCalledWith("root", {
      type: "server",
      message: "form-msg",
    });
  });

  it("does nothing when given an empty errors object", () => {
    const setError = vi.fn();
    applyGuestlistErrorsToForm(
      {
        setError,
      } as unknown as Parameters<typeof applyGuestlistErrorsToForm>[0],
      {},
    );
    expect(setError).not.toHaveBeenCalled();
  });
});
