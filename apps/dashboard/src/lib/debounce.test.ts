import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createDebouncer } from "./debounce";

describe("createDebouncer", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("coalesces rapid calls into one invocation with the final args after the delay", () => {
    const fn = vi.fn();
    const d = createDebouncer(fn, 500);
    d.call(1);
    d.call(2);
    d.call(3);
    expect(fn).not.toHaveBeenCalled();
    vi.advanceTimersByTime(499);
    expect(fn).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith(3);
  });

  it("tracks pending state across the delay window", () => {
    const d = createDebouncer(vi.fn(), 500);
    expect(d.isPending()).toBe(false);
    d.call(1);
    expect(d.isPending()).toBe(true);
    vi.advanceTimersByTime(500);
    expect(d.isPending()).toBe(false);
  });

  it("flush invokes immediately with the latest args and clears pending", () => {
    const fn = vi.fn();
    const d = createDebouncer(fn, 500);
    d.call(7);
    d.flush();
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith(7);
    expect(d.isPending()).toBe(false);
    vi.advanceTimersByTime(500);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("flush with nothing pending is a no-op", () => {
    const fn = vi.fn();
    createDebouncer(fn, 500).flush();
    expect(fn).not.toHaveBeenCalled();
  });

  it("cancel drops the pending call", () => {
    const fn = vi.fn();
    const d = createDebouncer(fn, 500);
    d.call(1);
    d.cancel();
    vi.advanceTimersByTime(500);
    expect(fn).not.toHaveBeenCalled();
    expect(d.isPending()).toBe(false);
  });
});
