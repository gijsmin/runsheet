import { PlanLimitUpgradePrompt } from "@/modules/workspaces/billing/components/plan-limit-upgrade-prompt";
import type { PlanLimitErrorInfo } from "@/modules/workspaces/billing/lib/plan-limit-error";
import type { InviteMemberRowError } from "@/modules/workspaces/invitations/lib/submit-invite-member";

type InviteMemberFeedbackProps = {
  workspaceSlug: string;
  rowErrorId: string | undefined;
  formErrorId: string | undefined;
  rowError: InviteMemberRowError | null;
  formError: string | null;
  planLimitError: PlanLimitErrorInfo | null;
};

export const InviteMemberFeedback = ({
  workspaceSlug,
  rowErrorId,
  formErrorId,
  rowError,
  formError,
  planLimitError,
}: InviteMemberFeedbackProps) => (
  <>
    {rowError ? (
      <p id={rowErrorId} role="alert" className="text-sm text-destructive">
        {rowError.key}
      </p>
    ) : null}
    {planLimitError ? (
      <PlanLimitUpgradePrompt
        workspaceSlug={workspaceSlug}
        info={planLimitError}
        className="mb-0"
      />
    ) : null}
    {formError ? (
      <p id={formErrorId} role="alert" className="text-sm text-destructive">
        {formError}
      </p>
    ) : null}
  </>
);
