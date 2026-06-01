export interface AuthUser {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  avatarFileId: string | null;
  language: "en";
  timezone: string | null;
  emailVerifiedAt: Date | null;
  createdAt: Date;
}

export interface AuthSessionContext {
  id: string;
  userId: string;
  expiresAt: Date;
}
