import type {
  AttendeeLifecycleStage,
  AttendeeStatus,
} from "@generated/resolvers";

/**
 * Derives the read-only attendee lifecycle stage (0035) from the attendee status
 * plus the signals the viewer is permitted to see. Precedence: DECLINED >
 * PENDING > CHECKED_IN > ISSUED (>=1 issuable row and all of them issued) >
 * APPROVED. Check-in and issuing are independent, so a checked-in attendee may
 * have nothing issued and vice versa; a partial-issued attendee stays APPROVED.
 * Pure (no DB / GraphQL context) so the precedence is unit-tested directly.
 */
export const deriveLifecycleStage = (args: {
  status: AttendeeStatus;
  hasActiveCheckIn: boolean;
  issuableCount: number;
  issuedCount: number;
}): AttendeeLifecycleStage => {
  if (args.status === "DECLINED") return "DECLINED";
  if (args.status === "PENDING") return "PENDING";
  if (args.hasActiveCheckIn) return "CHECKED_IN";
  if (args.issuableCount > 0 && args.issuedCount >= args.issuableCount) {
    return "ISSUED";
  }
  return "APPROVED";
};
