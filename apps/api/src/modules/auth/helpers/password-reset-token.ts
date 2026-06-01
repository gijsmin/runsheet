export {
  generateActionToken as generatePasswordResetToken,
  hashActionToken as hashPasswordResetToken,
} from "./action-token";

/** Returns true when a reset row is still active at `now`. */
export const isPasswordResetUsable = (
  row: {
    expiresAt: Date;
    usedAt: Date | null;
    supersededAt: Date | null;
  },
  now = new Date(),
): boolean =>
  row.usedAt === null &&
  row.supersededAt === null &&
  row.expiresAt.getTime() > now.getTime();
