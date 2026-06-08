import type { PartnerContact, Repositories } from "@runsheet/database";
import { mapUniqueViolation } from "@/core/db/errors";

export const setPrimaryContact = async (
  repos: Repositories,
  args: Parameters<Repositories["partnerContacts"]["setPrimary"]>[0],
): Promise<PartnerContact> => {
  try {
    return await repos.partnerContacts.setPrimary(args);
  } catch (err) {
    throw (
      mapUniqueViolation(err, {
        code: "CONFLICT",
        message: "Partner already has a primary contact",
      }) ?? err
    );
  }
};
