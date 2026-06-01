import { describe, expect, it } from "vitest";
import {
  accountDialogSearchSchema,
  resolveAccountTab,
  withAccountDialogSearch,
  withoutAccountDialogSearch,
} from "./account-dialog-search";

describe("resolveAccountTab", () => {
  it.each([
    "profile",
    "password",
    "sessions",
    "google",
    "notifications",
  ] as const)("returns the value for known tab %s", (tab) => {
    expect(resolveAccountTab(tab)).toBe(tab);
  });

  it.each([
    undefined,
    null,
    42,
    "unknown",
    "PROFILE",
    "",
  ])("returns undefined for invalid value %s", (input) => {
    expect(resolveAccountTab(input)).toBeUndefined();
  });
});

describe("withAccountDialogSearch", () => {
  it("adds the account key while preserving unrelated keys", () => {
    expect(withAccountDialogSearch({ q: "test", page: 2 }, "profile")).toEqual({
      q: "test",
      page: 2,
      account: "profile",
    });
  });

  it("overwrites an existing account value", () => {
    expect(
      withAccountDialogSearch({ q: "t", account: "sessions" }, "password"),
    ).toEqual({ q: "t", account: "password" });
  });

  it("adds account when starting from an empty search", () => {
    expect(withAccountDialogSearch({}, "profile")).toEqual({
      account: "profile",
    });
  });
});

describe("withoutAccountDialogSearch", () => {
  it("removes only the account key", () => {
    expect(
      withoutAccountDialogSearch({ q: "t", account: "profile", page: 2 }),
    ).toEqual({ q: "t", page: 2 });
  });

  it("is a no-op when account is absent", () => {
    expect(withoutAccountDialogSearch({ q: "t" })).toEqual({ q: "t" });
  });

  it("returns an empty object when search had only account", () => {
    expect(withoutAccountDialogSearch({ account: "profile" })).toEqual({});
  });
});

describe("accountDialogSearchSchema", () => {
  it("parses a valid tab", () => {
    expect(accountDialogSearchSchema.parse({ account: "profile" })).toEqual({
      account: "profile",
    });
  });

  it("coerces an unknown value to profile so the dialog stays open", () => {
    expect(accountDialogSearchSchema.parse({ account: "unknown" })).toEqual({
      account: "profile",
    });
  });

  it("accepts an empty search", () => {
    expect(accountDialogSearchSchema.parse({})).toEqual({
      account: undefined,
    });
  });
});
