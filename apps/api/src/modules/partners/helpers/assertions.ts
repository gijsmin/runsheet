import type { Partner, PartnerContact } from "@runsheet/database";
import { ApiError } from "@/core/errors/api-error";

type EditablePartner = Partner & {
  status: Exclude<Partner["status"], "archived">;
};

/**
 * Throws `INVALID_INPUT "Partner is archived"` when the partner is archived,
 * mirroring `assertEventEditable`. Gates every write except `restorePartner`,
 * enforcing the archived-parent read-only rule (task 01 decision).
 */
export function assertPartnerEditable(
  partner: Partner,
): asserts partner is EditablePartner {
  if (partner.status === "archived") {
    throw new ApiError("INVALID_INPUT", "Partner is archived");
  }
}

/** Throws when an archived contact is about to be promoted to primary. */
export const assertContactCanBecomePrimary = (
  contact: Pick<PartnerContact, "status">,
): void => {
  if (contact.status !== "active") {
    throw new ApiError(
      "INVALID_INPUT",
      "Cannot set an archived contact as primary",
    );
  }
};
