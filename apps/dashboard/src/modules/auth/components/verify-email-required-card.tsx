import { useTranslation } from "@runsheet/i18n";
import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { MailCheckIcon } from "lucide-react";
import { AuthCard } from "@/modules/auth/components/auth-card";
import { StatusFeedbackCard } from "@/modules/auth/components/status-feedback-card";

type Props = {
  email: string;
  resending: boolean;
  onResend: () => void;
  onSignOut: () => void;
};

/** Pre-dashboard screen shown to authenticated users whose email is unverified. */
export const VerifyEmailRequiredCard = ({
  email,
  resending,
  onResend,
  onSignOut,
}: Props) => {
  const t = useTranslation();

  return (
    <AuthCard dataRoute="verify-email-required">
      <StatusFeedbackCard
        icon={<MailCheckIcon className="size-6" />}
        tone="info"
        title={t("auth.verifyRequired.title")}
        body={t("auth.verifyRequired.body", { email })}
        primaryCta={{
          label: resending ? (
            <>
              <Spinner data-icon="inline-start" />
              {t("auth.verifyRequired.resendingCta")}
            </>
          ) : (
            t("auth.verifyRequired.resendCta")
          ),
          onClick: onResend,
          disabled: resending,
        }}
        helper={
          <div className="text-center">
            <button
              type="button"
              onClick={onSignOut}
              className="font-medium text-auth-link hover:text-auth-link-hover"
            >
              {t("auth.verifyRequired.signOutCta")}
            </button>
          </div>
        }
      />
    </AuthCard>
  );
};
