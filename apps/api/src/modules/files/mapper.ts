import type {
  FileKind as GraphQLFileKind,
  FileStatus as GraphQLFileStatus,
} from "@generated/resolvers";
import type { File } from "@runsheet/database";

export type FileParent = {
  id: string;
  workspaceId: string | null;
  eventId: string | null;
  userId: string | null;
  kind: GraphQLFileKind;
  status: GraphQLFileStatus;
  storageProvider: string;
  bucket: string;
  storageKey: string;
  name: string;
  mimeType: string | null;
  sizeBytes: number | null;
  uploadedBy: string | null;
  uploadExpiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
  completedAt: Date | null;
  deletedAt: Date | null;
  storageDeletedAt: Date | null;
};

/** Maps a file DB row to the public GraphQL parent shape. */
export const toFileParent = (row: File): FileParent => ({
  id: row.id,
  workspaceId: row.workspaceId,
  eventId: row.eventId,
  userId: row.userId,
  kind: toGraphQLFileKind(row.kind),
  status: toGraphQLFileStatus(row.status),
  storageProvider: row.storageProvider,
  bucket: row.bucket,
  storageKey: row.storageKey,
  name: row.name,
  mimeType: row.mimeType,
  sizeBytes: row.sizeBytes,
  uploadedBy: row.uploadedBy,
  uploadExpiresAt: row.uploadExpiresAt,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
  completedAt: row.completedAt,
  deletedAt: row.deletedAt,
  storageDeletedAt: row.storageDeletedAt,
});

/** Maps a persisted file kind to the GraphQL enum literal. */
const toGraphQLFileKind = (kind: File["kind"]): GraphQLFileKind => {
  switch (kind) {
    case "workspace_logo":
      return "WORKSPACE_LOGO";
    case "event_image":
      return "EVENT_IMAGE";
    case "user_avatar":
      return "USER_AVATAR";
    case "template_media":
      return "TEMPLATE_MEDIA";
  }
};

/** Maps a persisted file status to the GraphQL enum literal. */
const toGraphQLFileStatus = (status: File["status"]): GraphQLFileStatus => {
  switch (status) {
    case "pending":
      return "PENDING";
    case "uploaded":
      return "UPLOADED";
    case "failed":
      return "FAILED";
  }
};
