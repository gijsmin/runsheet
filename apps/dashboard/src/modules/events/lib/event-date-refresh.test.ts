import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createEventDateRefreshController } from "@/modules/events/lib/event-date-refresh";

const DELAY = 200;
const SAVED = 1000;

const make = () => {
  const refresh = vi.fn();
  const controller = createEventDateRefreshController({
    delayMs: DELAY,
    savedVisibleMs: SAVED,
    refresh,
  });
  return { controller, refresh };
};

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("createEventDateRefreshController", () => {
  it("starts idle", () => {
    const { controller } = make();
    expect(controller.status()).toBe("idle");
  });

  it("coalesces a burst of successful mutations into a single refresh", () => {
    const { controller, refresh } = make();
    controller.beginMutation();
    controller.beginMutation();
    controller.endMutation("success");
    controller.endMutation("success");
    expect(refresh).not.toHaveBeenCalled();
    vi.advanceTimersByTime(DELAY);
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("refreshes on the trailing edge after the last mutation", () => {
    const { controller, refresh } = make();
    controller.beginMutation();
    controller.beginMutation();
    controller.endMutation("success");
    vi.advanceTimersByTime(100);
    controller.endMutation("success");
    vi.advanceTimersByTime(DELAY - 1);
    expect(refresh).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("stays saving until every mutation and the refresh settle", () => {
    const { controller } = make();
    controller.beginMutation();
    controller.beginMutation();
    expect(controller.status()).toBe("saving");
    controller.endMutation("success");
    expect(controller.status()).toBe("saving");
    controller.endMutation("success");
    expect(controller.status()).toBe("saving");
    vi.advanceTimersByTime(DELAY);
    expect(controller.status()).toBe("saved");
  });

  it("returns to idle after the saved window", () => {
    const { controller } = make();
    controller.beginMutation();
    controller.endMutation("success");
    vi.advanceTimersByTime(DELAY);
    expect(controller.status()).toBe("saved");
    vi.advanceTimersByTime(SAVED);
    expect(controller.status()).toBe("idle");
  });

  it("does not schedule a refresh for a failed-only batch", () => {
    const { controller, refresh } = make();
    controller.beginMutation();
    controller.endMutation("error");
    vi.advanceTimersByTime(DELAY * 2);
    expect(refresh).not.toHaveBeenCalled();
    expect(controller.status()).toBe("idle");
  });

  it("does not show saved when the batch also had an error", () => {
    const { controller, refresh } = make();
    controller.beginMutation();
    controller.beginMutation();
    controller.endMutation("success");
    controller.endMutation("error");
    vi.advanceTimersByTime(DELAY);
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(controller.status()).toBe("idle");
  });

  it("cancel clears a pending refresh and resets to idle", () => {
    const { controller, refresh } = make();
    controller.beginMutation();
    controller.endMutation("success");
    controller.cancel();
    vi.advanceTimersByTime(DELAY * 2);
    expect(refresh).not.toHaveBeenCalled();
    expect(controller.status()).toBe("idle");
  });

  it("notifies subscribers on status changes", () => {
    const refresh = vi.fn();
    const notify = vi.fn();
    const controller = createEventDateRefreshController({
      delayMs: DELAY,
      savedVisibleMs: SAVED,
      refresh,
      notify,
    });
    controller.beginMutation();
    expect(notify).toHaveBeenCalled();
  });
});
