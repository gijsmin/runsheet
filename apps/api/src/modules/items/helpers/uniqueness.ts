import type { Repositories } from "@runsheet/database";
import { ApiError } from "@/core/errors/api-error";

export const assertItemNameAvailable = async (
  repos: Repositories,
  args: { eventId: string; name: string; excludeItemId?: string },
): Promise<void> => {
  const existing = await repos.items.findByEventAndName(args);
  if (!existing) return;
  throw new ApiError("CONFLICT", "Item already exists", {
    path: ["name"],
  });
};
