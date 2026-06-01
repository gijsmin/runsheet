import { describe, expect, it } from "vitest";
import {
  AVATAR_MAX_BYTES,
  isAllowedAvatarFile,
  isAllowedAvatarMimeType,
  isWithinAvatarSize,
} from "./avatar-file-validation";

const makeFile = (size: number, type: string, name = "avatar.png"): File =>
  new File([new Uint8Array(size)], name, { type });

describe("isAllowedAvatarMimeType", () => {
  it.each(["image/png", "image/jpeg", "image/webp"])("accepts %s", (type) => {
    expect(isAllowedAvatarMimeType(makeFile(10, type))).toBe(true);
  });

  it.each([
    "image/gif",
    "image/heic",
    "application/pdf",
    "text/plain",
    "",
  ])("rejects %s", (type) => {
    expect(isAllowedAvatarMimeType(makeFile(10, type))).toBe(false);
  });
});

describe("isAllowedAvatarFile", () => {
  it.each([
    ["avatar.png", "image/png"],
    ["avatar.jpg", "image/jpeg"],
    ["avatar.jpeg", "image/jpeg"],
    ["avatar.webp", "image/webp"],
  ])("accepts %s with MIME type %s", (name, type) => {
    expect(isAllowedAvatarFile(makeFile(10, type, name))).toBe(true);
  });

  it("rejects an invalid extension even when the MIME type is allowed", () => {
    expect(isAllowedAvatarFile(makeFile(10, "image/png", "avatar.gif"))).toBe(
      false,
    );
  });

  it("rejects an allowed extension when the MIME type is invalid", () => {
    expect(
      isAllowedAvatarFile(makeFile(10, "application/pdf", "avatar.png")),
    ).toBe(false);
  });
});

describe("isWithinAvatarSize", () => {
  it("accepts files at the boundary (4 MB)", () => {
    expect(isWithinAvatarSize(makeFile(AVATAR_MAX_BYTES, "image/png"))).toBe(
      true,
    );
  });

  it("rejects files over the boundary", () => {
    expect(
      isWithinAvatarSize(makeFile(AVATAR_MAX_BYTES + 1, "image/png")),
    ).toBe(false);
  });

  it("accepts a tiny file", () => {
    expect(isWithinAvatarSize(makeFile(1, "image/png"))).toBe(true);
  });

  it("honors a custom ceiling", () => {
    expect(isWithinAvatarSize(makeFile(2048, "image/png"), 1024)).toBe(false);
    expect(isWithinAvatarSize(makeFile(1024, "image/png"), 1024)).toBe(true);
  });
});
