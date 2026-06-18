import { describe, expect, it } from "vitest";
import { deriveLifecycleStage } from "./lifecycle-stage";

describe("deriveLifecycleStage", () => {
  it("declined wins over check-in and issuing", () => {
    expect(
      deriveLifecycleStage({
        status: "DECLINED",
        hasActiveCheckIn: true,
        issuableCount: 3,
        issuedCount: 3,
      }),
    ).toBe("DECLINED");
  });

  it("pending wins over check-in and issuing", () => {
    expect(
      deriveLifecycleStage({
        status: "PENDING",
        hasActiveCheckIn: true,
        issuableCount: 2,
        issuedCount: 2,
      }),
    ).toBe("PENDING");
  });

  it("approved + active check-in is CHECKED_IN, outranking all-issued", () => {
    expect(
      deriveLifecycleStage({
        status: "APPROVED",
        hasActiveCheckIn: true,
        issuableCount: 2,
        issuedCount: 2,
      }),
    ).toBe("CHECKED_IN");
  });

  it("approved + all issuable issued is ISSUED", () => {
    expect(
      deriveLifecycleStage({
        status: "APPROVED",
        hasActiveCheckIn: false,
        issuableCount: 3,
        issuedCount: 3,
      }),
    ).toBe("ISSUED");
  });

  it("approved + partially issued stays APPROVED", () => {
    expect(
      deriveLifecycleStage({
        status: "APPROVED",
        hasActiveCheckIn: false,
        issuableCount: 3,
        issuedCount: 1,
      }),
    ).toBe("APPROVED");
  });

  it("approved with no issuable rows stays APPROVED (not vacuously ISSUED)", () => {
    expect(
      deriveLifecycleStage({
        status: "APPROVED",
        hasActiveCheckIn: false,
        issuableCount: 0,
        issuedCount: 0,
      }),
    ).toBe("APPROVED");
  });

  it("check-in and issuing are orthogonal: checked-in with nothing issued", () => {
    expect(
      deriveLifecycleStage({
        status: "APPROVED",
        hasActiveCheckIn: true,
        issuableCount: 2,
        issuedCount: 0,
      }),
    ).toBe("CHECKED_IN");
  });
});
