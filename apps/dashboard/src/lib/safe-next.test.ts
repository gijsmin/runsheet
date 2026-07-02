import { describe, expect, it } from "vitest";
import {
  pickPostAuthDestination,
  readSafeNextParam,
  safeNextPath,
} from "@/lib/safe-next";

describe("safeNextPath", () => {
  it("accepts safe same-origin paths", () => {
    expect(safeNextPath("/foo")).toBe("/foo");
    expect(safeNextPath("/foo?bar=baz")).toBe("/foo?bar=baz");
    expect(safeNextPath("/invite/abc")).toBe("/invite/abc");
  });

  it("rejects unsafe redirect targets", () => {
    expect(safeNextPath("//evil.com")).toBeNull();
    expect(safeNextPath("/%2Fevil.com")).toBeNull();
    expect(safeNextPath("https://evil.com/x")).toBeNull();
    expect(safeNextPath("javascript:alert(1)")).toBeNull();
    expect(safeNextPath(" /foo")).toBeNull();
    expect(safeNextPath("foo")).toBeNull();
    expect(safeNextPath("")).toBeNull();
    expect(safeNextPath(undefined)).toBeNull();
  });
});

describe("pickPostAuthDestination", () => {
  it("falls back to home for null or auth-form destinations", () => {
    expect(pickPostAuthDestination(null)).toBe("/");
    expect(pickPostAuthDestination("/login")).toBe("/");
    expect(pickPostAuthDestination("/register?next=/events")).toBe("/");
  });

  it("returns non-auth destinations unchanged", () => {
    expect(pickPostAuthDestination("/invite/abc")).toBe("/invite/abc");
    expect(pickPostAuthDestination("/workspaces/new")).toBe("/workspaces/new");
  });
});

describe("readSafeNextParam", () => {
  it("reads only safe next values from route search params", () => {
    expect(readSafeNextParam({ next: "/workspaces" })).toBe("/workspaces");
    expect(readSafeNextParam({ next: "https://evil.test" })).toBeUndefined();
    expect(readSafeNextParam({ next: 1 })).toBeUndefined();
  });
});
