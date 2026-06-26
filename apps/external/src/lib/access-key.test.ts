import { describe, expect, it, vi } from "vitest";
import { scrubAccessKeyFromUrl } from "./access-key";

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

    scrubAccessKeyFromUrl("/b", replaceUrl);

    expect(setItem).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});
