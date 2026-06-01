import { describe, expect, it } from "vitest";
import {
  quantityLimitDraftToInput,
  validateItemQuantityLimitForSubmit,
} from "./quantity-limit";

describe("quantityLimitDraftToInput", () => {
  it("parses nullable positive integer quantity limits", () => {
    expect(quantityLimitDraftToInput("")).toEqual({ ok: true, value: null });
    expect(quantityLimitDraftToInput(" 25 ")).toEqual({
      ok: true,
      value: 25,
    });
    expect(quantityLimitDraftToInput("0")).toEqual({ ok: false });
    expect(quantityLimitDraftToInput("-1")).toEqual({ ok: false });
    expect(quantityLimitDraftToInput("1.5")).toEqual({ ok: false });
  });
});

describe("validateItemQuantityLimitForSubmit", () => {
  it("forces UNLIMITED submissions to null even when the draft has a stale limit", () => {
    expect(validateItemQuantityLimitForSubmit("UNLIMITED", 50)).toEqual({
      ok: true,
      quantityLimit: null,
    });
    expect(validateItemQuantityLimitForSubmit("UNLIMITED", null)).toEqual({
      ok: true,
      quantityLimit: null,
    });
  });

  it("rejects TOTAL without a positive integer limit", () => {
    expect(validateItemQuantityLimitForSubmit("TOTAL", null)).toEqual({
      ok: false,
      reason: "total_requires_positive_limit",
    });
    expect(validateItemQuantityLimitForSubmit("TOTAL", 0)).toEqual({
      ok: false,
      reason: "total_requires_positive_limit",
    });
    expect(validateItemQuantityLimitForSubmit("TOTAL", -5)).toEqual({
      ok: false,
      reason: "total_requires_positive_limit",
    });
    expect(validateItemQuantityLimitForSubmit("TOTAL", 1.5)).toEqual({
      ok: false,
      reason: "total_requires_positive_limit",
    });
  });

  it("accepts TOTAL with a positive integer limit", () => {
    expect(validateItemQuantityLimitForSubmit("TOTAL", 1)).toEqual({
      ok: true,
      quantityLimit: 1,
    });
    expect(validateItemQuantityLimitForSubmit("TOTAL", 250)).toEqual({
      ok: true,
      quantityLimit: 250,
    });
  });

  it("passes PER_DATE through unchanged (semantics not yet pinned)", () => {
    expect(validateItemQuantityLimitForSubmit("PER_DATE", null)).toEqual({
      ok: true,
      quantityLimit: null,
    });
    expect(validateItemQuantityLimitForSubmit("PER_DATE", 5)).toEqual({
      ok: true,
      quantityLimit: 5,
    });
  });
});
