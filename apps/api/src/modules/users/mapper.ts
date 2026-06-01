import type { AuthUser } from "../auth/types";

export type GqlLanguage = "EN";

export type UserParent = {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  avatarFileId: string | null;
  language: GqlLanguage;
  timezone: string | null;
  emailVerifiedAt: Date | null;
  createdAt: Date;
};

const DB_TO_GQL_LANGUAGE: Record<AuthUser["language"], GqlLanguage> = {
  en: "EN",
};

const toGqlLanguage = (language: AuthUser["language"]): GqlLanguage =>
  DB_TO_GQL_LANGUAGE[language];

const GQL_TO_DB_LANGUAGE: Record<GqlLanguage, AuthUser["language"]> = {
  EN: "en",
};

export const toDbLanguage = (language: GqlLanguage): AuthUser["language"] =>
  GQL_TO_DB_LANGUAGE[language];

export const toUser = (user: AuthUser): UserParent => ({
  id: user.id,
  email: user.email,
  firstName: user.firstName,
  lastName: user.lastName,
  avatarFileId: user.avatarFileId,
  language: toGqlLanguage(user.language),
  timezone: user.timezone,
  emailVerifiedAt: user.emailVerifiedAt,
  createdAt: user.createdAt,
});
