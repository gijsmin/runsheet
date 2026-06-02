import { useTranslation } from "@runsheet/i18n";
import { RefreshCwIcon, TriangleAlertIcon } from "lucide-react";
import { AuthCard } from "@/modules/auth/components/auth-card";
import { StatusFeedbackCard } from "@/modules/auth/components/status-feedback-card";

export const UnavailableInvitationCard = () => {
  const t = useTranslation();
  return (
    <AuthCard dataRoute="invite-unavailable">
      <StatusFeedbackCard
        alert
        icon={<TriangleAlertIcon className="size-6" />}
        tone="danger"
        title={t("auth.invitations.unavailable.title")}
        body={t("auth.invitations.unavailable.body")}
        primaryCta={{
          label: t("auth.invitations.unavailable.cta"),
          to: "/login",
        }}
      />
    </AuthCard>
  );
};

export const GenericInvitationErrorCard = ({
  onRetry,
}: {
  onRetry: () => void;
}) => {
  const t = useTranslation();
  return (
    <AuthCard dataRoute="invite-error">
      <StatusFeedbackCard
        alert
        icon={<RefreshCwIcon className="size-6" />}
        tone="danger"
        title={t("auth.invitations.generic.title")}
        body={t("auth.invitations.generic.body")}
        primaryCta={{
          label: t("auth.invitations.generic.retry"),
          onClick: onRetry,
        }}
      />
    </AuthCard>
  );
};
