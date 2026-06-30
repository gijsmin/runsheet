import { describe, expect, it } from "vitest";
import { createStorageKey } from "./storage-key";

const FILE_ID = "11111111-1111-4111-8111-111111111111";

describe("createStorageKey", () => {
  it("builds a flat {fileId}.{extension} key", () => {
    expect(createStorageKey({ fileId: FILE_ID, extension: "png" })).toBe(
      `${FILE_ID}.png`,
    );
    expect(createStorageKey({ fileId: FILE_ID, extension: "webp" })).toBe(
      `${FILE_ID}.webp`,
    );
  });

  it("carries no workspace/event/user identity or path nesting", () => {
    const key = createStorageKey({ fileId: FILE_ID, extension: "jpg" });
    expect(key).not.toContain("/");
    expect(key).toBe(`${FILE_ID}.jpg`);
  });

  it("requires a fileId and an extension", () => {
    expect(() => createStorageKey({ fileId: "", extension: "png" })).toThrow(
      "fileId is required",
    );
    expect(() => createStorageKey({ fileId: FILE_ID, extension: "" })).toThrow(
      "extension is required",
    );
  });
});
