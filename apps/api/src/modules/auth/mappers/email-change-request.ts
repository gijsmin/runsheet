import type { EmailChangeRequest as EmailChangeRequestRow } from "@runsheet/database";

export type EmailChangeRequestParent = {
  id: string;
  newEmail: string;
  expiresAt: Date;
  createdAt: Date;
};

/** GraphQL projection of an `email_change_requests` row. Hides token hashes,
 * old-email snapshot, requesting IP/UA, and lifecycle timestamps. */
export const toEmailChangeRequest = (
  row: EmailChangeRequestRow,
): EmailChangeRequestParent => ({
  id: row.id,
  newEmail: row.newEmail,
  expiresAt: row.expiresAt,
  createdAt: row.createdAt,
});
