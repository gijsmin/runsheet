import { describe, expect, it, vi } from "vitest";
import { captureAccessKey, scrubAccessKeyFromUrl } from "./access-key";

const KEY = "k".repeat(24);

describe("captureAccessKey", () => {
  it("returns the key unchanged (capture-once seam)", () => {
    expect(captureAccessKey(KEY)).toBe(KEY);
  });
});

describe("scrubAccessKeyFromUrl", () => {
  it("replaces the history entry with the key-free path, preserving state", () => {
    const state = { foo: 1 };
    const replaceState = vi.fn();
    const history = { state, replaceState } as unknown as History;

    scrubAccessKeyFromUrl("/b", history);

    expect(replaceState).toHaveBeenCalledWith(state, "", "/b");
    // the scrubbed path carries no 24-char access key
    expect(replaceState.mock.calls[0]?.[2]).not.toMatch(/[A-Za-z0-9]{24}/);
  });

  it("never writes the access key to storage", () => {
    const setItem = vi.fn();
    vi.stubGlobal("localStorage", { setItem } as unknown as Storage);
    vi.stubGlobal("sessionStorage", { setItem } as unknown as Storage);
    const replaceState = vi.fn();

    const key = captureAccessKey(KEY);
    scrubAccessKeyFromUrl("/b", {
      state: null,
      replaceState,
    } as unknown as History);

    expect(key).toBe(KEY);
    expect(setItem).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});
