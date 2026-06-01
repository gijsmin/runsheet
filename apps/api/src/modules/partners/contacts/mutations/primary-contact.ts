import type { PartnerContact, Repositories } from "@runsheet/database";
import { isUniqueViolation, mapPostgresError } from "@/core/db/errors";
import { ApiError } from "@/core/errors/api-error";

export const setPrimaryContact = async (
  repos: Repositories,
  args: Parameters<Repositories["partnerContacts"]["setPrimary"]>[0],
): Promise<PartnerContact> => {
  try {
    return await repos.partnerContacts.setPrimary(args);
  } catch (err) {
    if (isUniqueViolation(err)) {
      throw new ApiError("CONFLICT", "Partner already has a primary contact", {
        cause: err,
      });
    }
    throw mapPostgresError(err) ?? err;
  }
};
