import { describe, expect, it, vi } from "vitest";
import { captureAccessKey, scrubAccessKeyFromUrl } from "./access-key";

const KEY = "k".repeat(24);

describe("captureAccessKey", () => {
  it("returns the key unchanged (capture-once seam)", () => {
    expect(captureAccessKey(KEY)).toBe(KEY);
  });
});

describe("scrubAccessKeyFromUrl", () => {
  it("replaces the history entry with the key-free path via the injected writer", () => {
    const replaceUrl = vi.fn();

    scrubAccessKeyFromUrl("/b", replaceUrl);

    // In node (no window) the preserved state is null; the URL is the scrubbed path.
    expect(replaceUrl).toHaveBeenCalledWith(null, "/b");
    // the scrubbed path carries no 24-char access key
    expect(replaceUrl.mock.calls[0]?.[1]).not.toMatch(/[A-Za-z0-9]{24}/);
  });

  it("never writes the access key to storage", () => {
    const setItem = vi.fn();
    vi.stubGlobal("localStorage", { setItem } as unknown as Storage);
    vi.stubGlobal("sessionStorage", { setItem } as unknown as Storage);
    const replaceUrl = vi.fn();

    const key = captureAccessKey(KEY);
    scrubAccessKeyFromUrl("/b", replaceUrl);

    expect(key).toBe(KEY);
    expect(setItem).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});
