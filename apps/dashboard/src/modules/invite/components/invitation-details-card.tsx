import { useTranslation } from "@runsheet/i18n";
import type { ReactNode } from "react";
import { WorkspaceAvatar } from "@/components/data-display/workspace-avatar";
import type { InvitationPreviewFragment } from "@/graphql/fragments/invitation-preview";
import type { FragmentOf } from "@/lib/graphql";

type InvitationPreview = FragmentOf<typeof InvitationPreviewFragment>;

type Props = {
  invitation: InvitationPreview;
  action: ReactNode;
};

/** Shared invitation body used by preview, accept, and mismatch states. */
export const InvitationDetailsCard = ({ invitation, action }: Props) => {
  const t = useTranslation();
  const inviterName = formatInviterName(invitation.invitedBy);
  const displayedInviter =
    inviterName || t("auth.invitations.preview.unknownInviter");

  return (
    <div className="flex flex-col">
      <div className="mb-6 flex items-center justify-between gap-4 rounded-auth-input border border-border bg-surface-2 px-4 py-3 shadow-[var(--shadow-input-inset)]">
        <div className="flex min-w-0 items-center gap-3">
          <WorkspaceAvatar
            workspace={invitation.workspace}
            size="md"
            shape="square"
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-foreground">
              {invitation.workspace.name}
            </p>
            <p className="mt-0.5 truncate text-xs text-text-3">
              {t("auth.invitations.preview.invitedBy", {
                inviterName: displayedInviter,
              })}
            </p>
          </div>
        </div>
      </div>

      <h1 className="text-2xl font-semibold leading-heading tracking-display text-foreground sm:text-heading">
        {t("auth.invitations.preview.title")}
      </h1>
      <p className="mt-2 mb-5 text-sm leading-body text-text-3">
        {t("auth.invitations.preview.body", {
          workspaceName: invitation.workspace.name,
          roleName: invitation.role.name,
        })}
      </p>

      <dl className="mb-5 grid grid-cols-[minmax(5.5rem,auto)_1fr] gap-x-4 gap-y-3 rounded-auth-input border border-border bg-surface-2 px-4 py-3 text-xs shadow-[var(--shadow-input-inset)]">
        <dt className="text-text-3">
          {t("auth.invitations.details.workspace")}
        </dt>
        <dd className="font-medium text-foreground">
          {invitation.workspace.name}
        </dd>
        <dt className="text-text-3">{t("auth.invitations.details.inviter")}</dt>
        <dd className="font-medium text-foreground">{displayedInviter}</dd>
        <dt className="text-text-3">{t("auth.invitations.details.role")}</dt>
        <dd className="font-medium text-foreground">{invitation.role.name}</dd>
        <dt className="text-text-3">{t("auth.invitations.details.sentTo")}</dt>
        <dd className="font-medium text-foreground">{invitation.email}</dd>
      </dl>

      {action}
    </div>
  );
};

const formatInviterName = (user: {
  firstName?: string | null;
  lastName?: string | null;
}): string =>
  [user.firstName?.trim(), user.lastName?.trim()].filter(Boolean).join(" ");
