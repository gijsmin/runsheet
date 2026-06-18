import type { TranslationKey } from "@runsheet/i18n";
import { inviteWorkspaceMemberInputSchema } from "@runsheet/validation";
import { isAppError } from "@/lib/app-error";
import type { PlanLimitErrorInfo } from "@/modules/workspaces/billing/lib/plan-limit-error";
import { parsePlanLimitError } from "@/modules/workspaces/billing/lib/plan-limit-error";
import { classifyInviteError } from "@/modules/workspaces/invitations/lib/invite-error-map";
import type { InviteEventGrantDraftRow } from "@/modules/workspaces/invitations/lib/invite-event-grant-draft";
import { buildInviteEventGrantPayload } from "@/modules/workspaces/invitations/lib/invite-event-grant-payload";

export type InviteMemberRowError = {
  eventId: string;
  roleId: string;
  key: string;
};

type InviteMemberSubmitError =
  | { level: "row"; row: InviteMemberRowError }
  | { level: "form"; message: string };

export const submitInviteMember = async (args: {
  email: string;
  roleId: string;
  draft: readonly InviteEventGrantDraftRow[];
  allEvents: boolean;
  inviteWorkspaceMember: (input: {
    email: string;
    roleId: string;
    eventGrants?: { eventId: string; roleId: string }[] | null;
  }) => Promise<unknown>;
  onError: (error: InviteMemberSubmitError) => void;
  onPlanLimitError: (error: PlanLimitErrorInfo) => void;
  onSuccess: () => void;
  translateKey: (key: TranslationKey) => string;
}): Promise<void> => {
  const payload = buildInviteEventGrantPayload({
    draft: args.draft,
    allEvents: args.allEvents,
  });
  const parsed = inviteWorkspaceMemberInputSchema.safeParse({
    email: args.email,
    roleId: args.roleId,
    ...(payload === undefined ? {} : { eventGrants: [...payload] }),
  });
  if (!parsed.success) {
    args.onError({
      level: "form",
      message: args.translateKey("members.invite.errors.invalid"),
    });
    return;
  }

  try {
    await args.inviteWorkspaceMember({
      email: parsed.data.email,
      roleId: parsed.data.roleId,
      eventGrants: parsed.data.eventGrants ?? null,
    });
    args.onSuccess();
  } catch (error) {
    const appError = isAppError(error) ? error : null;
    const planLimitError = parsePlanLimitError(appError);
    if (planLimitError) {
      args.onPlanLimitError(planLimitError);
      return;
    }
    const classification = classifyInviteError(appError);
    if (classification.level === "row") {
      // Place the error on the grant the backend rejected when it identifies it;
      // otherwise fall back to the last draft row.
      const fallback = args.draft[args.draft.length - 1];
      const target = classification.targetGrant ?? fallback;
      args.onError({
        level: "row",
        row: {
          eventId: target?.eventId ?? "",
          roleId: target?.roleId ?? "",
          key: args.translateKey(classification.key),
        },
      });
      return;
    }
    args.onError({
      level: "form",
      message: args.translateKey(classification.key),
    });
  }
};
