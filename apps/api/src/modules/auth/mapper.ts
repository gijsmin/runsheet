import type { User } from "@runsheet/database";
import type { AuthUser } from "./types";

export const toAuthUser = (user: User): AuthUser => ({
  id: user.id,
  email: user.email,
  firstName: user.firstName,
  lastName: user.lastName,
  avatarFileId: user.avatarFileId,
  language: user.language,
  timezone: user.timezone,
  emailVerifiedAt: user.emailVerifiedAt,
  createdAt: user.createdAt,
});
