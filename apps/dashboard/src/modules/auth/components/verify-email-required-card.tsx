import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { MailCheckIcon } from "lucide-react";
import { AuthCard } from "@/modules/auth/components/auth-card";
import { AuthFooter } from "@/modules/auth/components/auth-footer";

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
      <div
        className="mb-4 flex size-14 items-center justify-center rounded-auth-burst bg-brand-soft text-brand-soft-fg"
        aria-hidden="true"
      >
        <MailCheckIcon className="size-6" />
      </div>
      <h1 className="text-2xl font-semibold leading-heading tracking-display text-foreground sm:text-heading">
        {t("auth.verifyRequired.title")}
      </h1>
      <p className="mt-2 mb-5 text-sm leading-body text-text-3">
        {t("auth.verifyRequired.body", { email })}
      </p>

      <Button
        type="button"
        variant="default"
        size="lg"
        className="w-full font-medium"
        disabled={resending}
        onClick={onResend}
      >
        {resending ? (
          <>
            <Spinner data-icon="inline-start" />
            {t("auth.verifyRequired.resendingCta")}
          </>
        ) : (
          t("auth.verifyRequired.resendCta")
        )}
      </Button>

      <AuthFooter>
        <div className="text-center">
          <button
            type="button"
            onClick={onSignOut}
            className="font-medium text-auth-link hover:text-auth-link-hover"
          >
            {t("auth.verifyRequired.signOutCta")}
          </button>
        </div>
      </AuthFooter>
    </AuthCard>
  );
};
