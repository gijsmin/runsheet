import { afterEach, describe, expect, it, vi } from "vitest";
import { scheduleDebouncedSearchChange } from "./debounced-search";

describe("scheduleDebouncedSearchChange", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("skips unchanged search text", () => {
    vi.useFakeTimers();
    const onSearchChange = vi.fn();

    const cancel = scheduleDebouncedSearchChange({
      search: { search: "ada" },
      value: "ada",
      onSearchChange,
    });

    vi.runAllTimers();
    expect(cancel).toBeUndefined();
    expect(onSearchChange).not.toHaveBeenCalled();
  });

  it("debounces route search updates", () => {
    vi.useFakeTimers();
    const onSearchChange = vi.fn();

    scheduleDebouncedSearchChange({
      search: { search: "", status: "active" },
      value: "ada",
      onSearchChange,
      delayMs: 25,
    });

    vi.advanceTimersByTime(24);
    expect(onSearchChange).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(onSearchChange).toHaveBeenCalledWith({
      search: "ada",
      status: "active",
    });
  });

  it("cancels pending updates", () => {
    vi.useFakeTimers();
    const onSearchChange = vi.fn();

    const cancel = scheduleDebouncedSearchChange({
      search: { search: "" },
      value: "ada",
      onSearchChange,
    });

    cancel?.();
    vi.runAllTimers();
    expect(onSearchChange).not.toHaveBeenCalled();
  });
});
