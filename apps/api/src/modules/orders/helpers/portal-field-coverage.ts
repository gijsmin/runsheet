import type { Guestlist, Repositories } from "@runsheet/database";
import { ApiError } from "@/core/errors/api-error";

/**
 * Portal-field coverage gate (spec 0032 D10): for every guestlist allowed on
 * the order, every required custom field must be `portal_editable`, otherwise
 * the partner could never complete a submit. Required fields are never
 * auto-exposed — send is blocked instead.
 */
export const assertPortalFieldCoverage = async (
  repos: Repositories,
  guestlists: readonly Guestlist[],
): Promise<void> => {
  if (guestlists.length === 0) return;
  const fields = await repos.customFields.listByGuestlistIds({
    guestlistIds: guestlists.map((guestlist) => guestlist.id),
  });
  for (const guestlist of guestlists) {
    const uncovered = fields.filter(
      (field) =>
        field.guestlistId === guestlist.id &&
        field.required &&
        !field.portalEditable,
    );
    if (uncovered.length > 0) {
      const noun =
        uncovered.length === 1
          ? "1 required field that is"
          : `${uncovered.length} required fields that are`;
      throw new ApiError(
        "INVALID_INPUT",
        `${guestlist.name} guestlist has ${noun} not enabled for partner portal submission. Enable them for portal use or adjust the guestlist requirements before sending this order.`,
      );
    }
  }
};
