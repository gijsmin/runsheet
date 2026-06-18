export {
  generateActionToken as generatePasswordResetToken,
  hashActionToken as hashPasswordResetToken,
} from "./action-token";

/** Returns true when a reset row is still active at `now`. */
export const isPasswordResetUsable = (
  row: {
    expiresAt: Date;
    consumedAt: Date | null;
    supersededAt: Date | null;
  },
  now = new Date(),
): boolean =>
  row.consumedAt === null &&
  row.supersededAt === null &&
  row.expiresAt.getTime() > now.getTime();
