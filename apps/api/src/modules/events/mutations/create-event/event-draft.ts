import type { Event, Repositories } from "@runsheet/database";
import { isUniqueViolation, mapPostgresError } from "@/core/db/errors";
import { ApiError, throwApiError } from "@/core/errors/api-error";
import { eventSlugCandidates } from "../../event/slug";
import type { EventCreateFields } from "./types";

const MAX_SLUG_ATTEMPTS = 5;

export const insertEventDraft = async ({
  fields,
  repos,
  slug,
}: {
  fields: EventCreateFields;
  repos: Repositories;
  slug?: string;
}): Promise<Event> =>
  slug
    ? insertWithSuppliedSlug(repos, fields, slug)
    : insertWithDerivedSlug(repos, fields);

/** Inserts with a user-supplied slug; a unique violation maps to SLUG_TAKEN (no retry). */
const insertWithSuppliedSlug = async (
  repos: Repositories,
  fields: EventCreateFields,
  slug: string,
): Promise<Event> => {
  try {
    return await repos.events.create({ ...fields, slug });
  } catch (err) {
    if (isUniqueViolation(err)) {
      throwApiError("SLUG_TAKEN", "Event slug is already in use", {
        path: ["slug"],
      });
    }
    throw mapPostgresError(err) ?? err;
  }
};

/** Inserts with a slug derived from `name`, trying `-N` candidates; throws CONFLICT after MAX_SLUG_ATTEMPTS. */
const insertWithDerivedSlug = async (
  repos: Repositories,
  fields: EventCreateFields,
): Promise<Event> => {
  for (const candidate of eventSlugCandidates(fields.name, MAX_SLUG_ATTEMPTS)) {
    const created = await repos.events.createIfSlugAvailable({
      ...fields,
      slug: candidate,
    });
    if (created) return created;
  }
  throw new ApiError("CONFLICT", "Could not allocate event slug");
};
