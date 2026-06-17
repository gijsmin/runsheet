import {
  type ActivityLog,
  decodeWorkspaceActivityCursor,
  type WorkspaceActivityCursor,
} from "@runsheet/database";
import { ApiError } from "@/core/errors/api-error";
import {
  type ActivityLogEntryParent,
  toActivityLogEntryParent,
} from "@/modules/activity/mapper";

const DEFAULT_ACTIVITY_FIRST = 25;
const MAX_ACTIVITY_FIRST = 100;

type ActivityConnectionPage = {
  rows: ActivityLog[];
  cursors: string[];
  hasNextPage: boolean;
  endCursor: string | null;
  totalCount: number | null;
};

export type ActivityConnectionResult = {
  edges: Array<{
    cursor: string;
    node: ActivityLogEntryParent;
  }>;
  pageInfo: { hasNextPage: boolean; endCursor: string | null };
  totalCount: number | null;
};

/** Parses the shared ActivityConnection page size arguments. */
export const parseActivityConnectionFirst = (
  first: number | null | undefined,
): number => {
  const value = first ?? DEFAULT_ACTIVITY_FIRST;
  if (!Number.isInteger(value) || value < 1 || value > MAX_ACTIVITY_FIRST) {
    throw new ApiError("INVALID_INPUT", "Invalid page size");
  }
  return value;
};

/** Parses the shared ActivityConnection keyset cursor argument. */
export const parseActivityConnectionCursor = (
  after: string | null | undefined,
): WorkspaceActivityCursor | null => {
  if (!after) return null;
  const cursor = decodeWorkspaceActivityCursor(after);
  if (!cursor) throw new ApiError("INVALID_INPUT", "Invalid cursor");
  return cursor;
};

/** Converts repository activity pages to the GraphQL connection shape. */
export const toActivityConnection = (
  page: ActivityConnectionPage,
): ActivityConnectionResult => ({
  edges: page.rows.map((row, index) => ({
    cursor: page.cursors[index] ?? "",
    node: toActivityLogEntryParent(row),
  })),
  pageInfo: {
    hasNextPage: page.hasNextPage,
    endCursor: page.endCursor,
  },
  totalCount: page.totalCount,
});
