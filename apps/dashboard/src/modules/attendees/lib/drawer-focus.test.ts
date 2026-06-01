import { describe, expect, it } from "vitest";
import { getDrawerFocusTrapTarget } from "./drawer-focus";

describe("getDrawerFocusTrapTarget", () => {
  it("keeps focus on the container when there are no tabbable children", () => {
    expect(
      getDrawerFocusTrapTarget({
        focusableCount: 0,
        currentIndex: -1,
        currentInsideTrap: true,
        shiftKey: false,
      }),
    ).toBe("container");
  });

  it("enters the trap at the first or last element when focus starts outside", () => {
    expect(
      getDrawerFocusTrapTarget({
        focusableCount: 3,
        currentIndex: -1,
        currentInsideTrap: false,
        shiftKey: false,
      }),
    ).toBe(0);
    expect(
      getDrawerFocusTrapTarget({
        focusableCount: 3,
        currentIndex: -1,
        currentInsideTrap: false,
        shiftKey: true,
      }),
    ).toBe(2);
  });

  it("wraps forward from the last element and backward from the first", () => {
    expect(
      getDrawerFocusTrapTarget({
        focusableCount: 3,
        currentIndex: 2,
        currentInsideTrap: true,
        shiftKey: false,
      }),
    ).toBe(0);
    expect(
      getDrawerFocusTrapTarget({
        focusableCount: 3,
        currentIndex: 0,
        currentInsideTrap: true,
        shiftKey: true,
      }),
    ).toBe(2);
  });

  it("does not interfere with normal tab order inside the trap", () => {
    expect(
      getDrawerFocusTrapTarget({
        focusableCount: 3,
        currentIndex: 1,
        currentInsideTrap: true,
        shiftKey: false,
      }),
    ).toBeNull();
    expect(
      getDrawerFocusTrapTarget({
        focusableCount: 3,
        currentIndex: 1,
        currentInsideTrap: true,
        shiftKey: true,
      }),
    ).toBeNull();
  });
});
