import { afterEach, describe, expect, it, vi } from "vitest";
import {
  applyAutosaveResultToForm,
  clearAutosaveConfirmationTimer,
  scheduleAutosaveConfirmation,
} from "@/components/form/use-autosave-form";

describe("scheduleAutosaveConfirmation", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("delays pending confirmation until the configured delay elapses", () => {
    vi.useFakeTimers();
    const timerRef = { current: null };
    const setPending = vi.fn();

    scheduleAutosaveConfirmation({
      delayMs: 150,
      setPending,
      submission: "slug",
      timerRef,
    });

    expect(setPending).not.toHaveBeenCalled();
    vi.advanceTimersByTime(149);
    expect(setPending).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(setPending).toHaveBeenCalledWith("slug");
  });

  it("clears a queued confirmation before it opens", () => {
    vi.useFakeTimers();
    const timerRef = { current: null };
    const setPending = vi.fn();

    scheduleAutosaveConfirmation({
      delayMs: 150,
      setPending,
      submission: "slug",
      timerRef,
    });
    clearAutosaveConfirmationTimer(timerRef);
    vi.advanceTimersByTime(150);

    expect(setPending).not.toHaveBeenCalled();
  });
});

describe("applyAutosaveResultToForm", () => {
  it("updates the saved field default while preserving other dirty values", () => {
    const form = {
      reset: vi.fn(),
      resetField: vi.fn(),
    };
    const nextValues = {
      firstName: "Ada",
      lastName: "Dirty unsaved local edit",
    };

    applyAutosaveResultToForm({
      field: "firstName",
      form,
      nextValues,
    });

    expect(form.reset).toHaveBeenCalledWith(nextValues, {
      keepDirtyValues: true,
    });
    expect(form.resetField).toHaveBeenCalledWith("firstName", {
      defaultValue: "Ada",
    });
  });
});
