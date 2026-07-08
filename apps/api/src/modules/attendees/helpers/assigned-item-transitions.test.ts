import type { AssignedItemStatus } from "@runsheet/database";
import { describe, expect, it } from "vitest";
import { isAllowedAssignedItemTransition } from "./assigned-item-transitions";

const STATUSES: readonly AssignedItemStatus[] = [
  "pending",
  "approved",
  "declined",
  "revoked",
];

/**
 * The complete legal set (spec 0032 CQ-1 / WP-10 + reactivation:
 * declined/revoked -> approved restores prior unit rows on quantity increase);
 * every other pair is illegal.
 */
const LEGAL: ReadonlySet<string> = new Set([
  "pending->approved",
  "pending->declined",
  "approved->revoked",
  "revoked->pending",
  "revoked->approved",
  "declined->approved",
]);

describe("isAllowedAssignedItemTransition", () => {
  it("allows exactly the legal transitions across the full matrix (same-status is not a transition)", () => {
    for (const from of STATUSES) {
      for (const to of STATUSES) {
        expect(
          isAllowedAssignedItemTransition(from, to),
          `${from} -> ${to}`,
        ).toBe(LEGAL.has(`${from}->${to}`));
      }
    }
  });
});
