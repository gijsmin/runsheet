import { apiUrl } from "@/lib/env";
import { safeNextPath } from "@/lib/safe-next";

export type GoogleOAuthStartIntent = "sign_in" | "link" | "invitation_accept";

export const buildGoogleOAuthStartUrl = (args: {
  intent: GoogleOAuthStartIntent;
  next?: string | null | undefined;
  invitationToken?: string | null | undefined;
}): string => {
  const url = new URL("/auth/oauth/google/start", apiUrl);
  url.searchParams.set("intent", args.intent);
  const safeNext = safeNextPath(args.next ?? null);
  if (safeNext) url.searchParams.set("next", safeNext);
  if (args.intent === "invitation_accept" && args.invitationToken) {
    url.searchParams.set("invitation_token", args.invitationToken);
  }
  return url.toString();
};
