import type { Repositories } from "@runsheet/database";
import { getEmailPreferenceByType } from "../preferences/catalog";
import { verifyUnsubscribeToken } from "./token";

export type ApplyUnsubscribeTokenResult =
  | { status: "disabled"; userId: string; emailType: string }
  | { status: "invalid" };

/** Verifies an unsubscribe token and disables its configurable email type. */
export const applyUnsubscribeToken = async (
  repos: Repositories,
  args: { token: string; secret: string },
): Promise<ApplyUnsubscribeTokenResult> => {
  const payload = verifyUnsubscribeToken(args.token, args.secret);
  if (!payload) return { status: "invalid" };

  const entry = getEmailPreferenceByType(payload.type);
  if (!entry || entry.mandatory) return { status: "invalid" };

  const user = await repos.users.findById(payload.uid);
  if (!user) return { status: "invalid" };

  await repos.emailPreferences.upsertOne({
    userId: payload.uid,
    emailType: payload.type,
    enabled: false,
  });
  return {
    status: "disabled",
    userId: payload.uid,
    emailType: payload.type,
  };
};
