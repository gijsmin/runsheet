import { describe, expect, it } from "vitest";
import {
  editorBlockCapabilities,
  isSingleInstanceBlockUsed,
} from "./block-capabilities";

describe("editorBlockCapabilities", () => {
  it("marks system blocks as non-removable and non-duplicatable", () => {
    const caps = editorBlockCapabilities("attendee_details");
    expect(caps?.removable).toBe(false);
    expect(caps?.duplicateable).toBe(false);
  });

  it("marks hybrid action buttons as non-removable with a locked action", () => {
    const email = editorBlockCapabilities("email_button");
    expect(email?.removable).toBe(false);
    expect(email?.actionEditable).toBe(false);
    expect(editorBlockCapabilities("order_button")?.removable).toBe(false);
  });

  it("marks editable content blocks as removable and duplicatable", () => {
    const caps = editorBlockCapabilities("paragraph");
    expect(caps?.removable).toBe(true);
    expect(caps?.duplicateable).toBe(true);
  });

  it("returns null for an unknown kind", () => {
    expect(editorBlockCapabilities("not_a_block")).toBeNull();
  });
});

describe("isSingleInstanceBlockUsed", () => {
  it("blocks re-inserting a non-duplicatable block already present", () => {
    expect(
      isSingleInstanceBlockUsed("email_button", new Set(["email_button"])),
    ).toBe(true);
    expect(
      isSingleInstanceBlockUsed(
        "attendee_details",
        new Set(["attendee_details"]),
      ),
    ).toBe(true);
  });

  it("allows a non-duplicatable block that is not present yet", () => {
    expect(
      isSingleInstanceBlockUsed("email_button", new Set(["paragraph"])),
    ).toBe(false);
  });

  it("always allows duplicatable content blocks", () => {
    expect(isSingleInstanceBlockUsed("paragraph", new Set(["paragraph"]))).toBe(
      false,
    );
  });

  it("does not block unknown kinds", () => {
    expect(
      isSingleInstanceBlockUsed("not_a_block", new Set(["not_a_block"])),
    ).toBe(false);
  });
});
