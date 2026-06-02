export type OAuthSessionResult = {
  raw: string;
  expiresAt: Date;
  sessionId: string;
};

export type GoogleOAuthFlowResult = {
  userId: string;
  providerAccountId: string;
  redirectPath: string;
  session: OAuthSessionResult | null;
  avatar: {
    userId: string;
    providerAccountId: string;
    pictureUrl: string | null;
  } | null;
};
