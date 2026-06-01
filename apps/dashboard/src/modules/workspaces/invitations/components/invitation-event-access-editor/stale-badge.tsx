import { useTranslation } from "@runsheet/i18n";
import { Badge } from "@runsheet/ui/components/ui/badge";
import type { InvitationEventGrantStaleness } from "@/modules/workspaces/invitations/lib/classify-invitation-event-grant";

const stalenessKey: Record<
  Exclude<InvitationEventGrantStaleness["kind"], "valid">,
  | "members.eventAccess.invitation.willNotApplyEventDeleted"
  | "members.eventAccess.invitation.willNotApplyEventArchived"
  | "members.eventAccess.invitation.willNotApplyRoleDeleted"
> = {
  "stale-event-deleted":
    "members.eventAccess.invitation.willNotApplyEventDeleted",
  "stale-event-archived":
    "members.eventAccess.invitation.willNotApplyEventArchived",
  "stale-role-deleted":
    "members.eventAccess.invitation.willNotApplyRoleDeleted",
};

export const InvitationEventAccessStaleBadge = ({
  classification,
}: {
  classification: Exclude<InvitationEventGrantStaleness, { kind: "valid" }>;
}) => {
  const t = useTranslation();
  const tooltipKey = stalenessKey[classification.kind];
  const tooltipId = `invite-grant-stale-${classification.kind}`;
  return (
    <>
      <Badge
        className="h-5 rounded-full border border-status-orange/30 bg-status-orange-soft px-2 text-or font-medium text-status-orange-fg"
        aria-describedby={tooltipId}
      >
        {t("members.eventAccess.invitation.willNotApply")}
      </Badge>
      <span id={tooltipId} className="sr-only">
        {t(tooltipKey)}
      </span>
    </>
  );
};
