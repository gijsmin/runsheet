import type { Repositories } from "@runsheet/database";
import {
  GUESTLIST_CODE_PREFIX_LENGTH,
  generateCustomFieldKey,
  guestlistSlugCandidates,
  toGuestlistCodePrefixBase,
} from "@runsheet/validation";
import { ApiError, throwApiError } from "@/core/errors/api-error";

const MAX_CANDIDATE_ATTEMPTS = 25;

export const allocateGuestlistSlug = async (
  repos: Repositories,
  args: { eventId: string; name: string },
): Promise<string> => {
  for (const slug of guestlistSlugCandidates(
    args.name,
    MAX_CANDIDATE_ATTEMPTS,
  )) {
    const taken = await repos.guestlists.findByEventAndSlug({
      eventId: args.eventId,
      slug,
    });
    if (!taken) return slug;
  }
  throw new ApiError("CONFLICT", "Could not allocate guestlist slug");
};

export const allocateGuestlistCodePrefix = async (
  repos: Repositories,
  args: { eventId: string; name: string },
): Promise<string> => {
  const base = toGuestlistCodePrefixBase(args.name);
  for (let attempt = 1; attempt <= MAX_CANDIDATE_ATTEMPTS; attempt++) {
    const candidate = candidateGuestlistCodePrefix(base, attempt);
    const taken = await repos.guestlists.existsByEventAndCodePrefix({
      eventId: args.eventId,
      codePrefix: candidate,
    });
    if (!taken) return candidate;
  }
  throw new ApiError("CONFLICT", "Could not allocate guestlist code prefix");
};

const candidateGuestlistCodePrefix = (
  base: string,
  attempt: number,
): string => {
  if (attempt === 1) return base;
  const suffix = String(attempt);
  return `${base.slice(0, GUESTLIST_CODE_PREFIX_LENGTH - suffix.length)}${suffix}`;
};

export const assertGuestlistUniqueFields = async (
  repos: Repositories,
  args: {
    eventId: string;
    name?: string;
    slug?: string;
    codePrefix?: string;
    excludeGuestlistId?: string;
  },
): Promise<void> => {
  if (args.name !== undefined) {
    const taken = await repos.guestlists.findByEventAndName({
      eventId: args.eventId,
      name: args.name,
      ...(args.excludeGuestlistId
        ? { excludeGuestlistId: args.excludeGuestlistId }
        : {}),
    });
    if (taken) {
      throwApiError("CONFLICT", "Guestlist name is already in use", {
        path: ["name"],
      });
    }
  }
  if (args.slug !== undefined) {
    const taken = await repos.guestlists.findByEventAndSlug({
      eventId: args.eventId,
      slug: args.slug,
      ...(args.excludeGuestlistId
        ? { excludeGuestlistId: args.excludeGuestlistId }
        : {}),
    });
    if (taken) {
      throwApiError("SLUG_TAKEN", "Guestlist slug is already in use", {
        path: ["slug"],
      });
    }
  }
  if (args.codePrefix !== undefined) {
    const taken = await repos.guestlists.existsByEventAndCodePrefix({
      eventId: args.eventId,
      codePrefix: args.codePrefix,
      ...(args.excludeGuestlistId
        ? { excludeGuestlistId: args.excludeGuestlistId }
        : {}),
    });
    if (taken) {
      throwApiError("CONFLICT", "Guestlist code prefix is already in use", {
        path: ["codePrefix"],
      });
    }
  }
};

export const allocateCustomFieldKey = async (
  repos: Repositories,
  args: { guestlistId: string; label: string },
): Promise<string> => {
  const base = generateCustomFieldKey(args.label);
  for (let attempt = 1; attempt <= MAX_CANDIDATE_ATTEMPTS; attempt++) {
    const suffix = attempt === 1 ? "" : `_${attempt}`;
    const candidate = `${base.slice(0, 60 - suffix.length)}${suffix}`;
    const taken = await repos.customFields.findByGuestlistAndKey({
      guestlistId: args.guestlistId,
      key: candidate,
    });
    if (!taken) return candidate;
  }
  throw new ApiError("CONFLICT", "Could not allocate custom-field key");
};
