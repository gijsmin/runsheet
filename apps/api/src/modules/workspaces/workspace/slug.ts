import { toWorkspaceSlugBase } from "@runsheet/validation";
import { isReservedWorkspaceSlug } from "../helpers/reserved-slugs";

const MAX_SLUG_LENGTH = 60;

/** Normalizes a display string to a URL-safe slug base, capped at 60 chars. */
export const toSlugBase = toWorkspaceSlugBase;

/** Returns the candidate slug for a given retry attempt; attempt 0 uses the base, later attempts append `-N` while keeping the total under 60 chars. */
export const workspaceSlugForAttempt = (
  base: string,
  attempt: number,
): string => {
  if (attempt <= 0) return base;
  const suffix = `-${attempt + 1}`;
  const maxBase = MAX_SLUG_LENGTH - suffix.length;
  const truncated = base.slice(0, Math.max(1, maxBase));
  return `${truncated}${suffix}`;
};

/** Returns derived slug candidates for a workspace name, skipping reserved values. */
export const workspaceSlugCandidates = (
  value: string,
  maxAttempts: number,
): string[] => {
  const base = toSlugBase(value);
  const candidates: string[] = [];
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const candidate = workspaceSlugForAttempt(base, attempt);
    if (!isReservedWorkspaceSlug(candidate)) {
      candidates.push(candidate);
    }
  }
  return candidates;
};
