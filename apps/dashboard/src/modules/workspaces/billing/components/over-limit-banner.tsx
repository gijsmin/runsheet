import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { Button } from "@runsheet/ui/components/ui/button";
import { CircleAlertIcon } from "lucide-react";

type PlanKey = "FREE" | "PRO" | "SCALE" | "ENTERPRISE";

type Props = {
  currentPlanKey: PlanKey;
  onUpgradeClick: () => void;
  contactHref?: string | undefined;
  disabled?: boolean;
  helperId?: string;
};

export const OverLimitBanner = ({
  currentPlanKey,
  onUpgradeClick,
  contactHref,
  disabled = false,
  helperId,
}: Props) => {
  const t = useTranslation();
  const isEnterprise = currentPlanKey === "ENTERPRISE";
  const isContactFlow = currentPlanKey === "SCALE" || isEnterprise;
  const action =
    isContactFlow && contactHref ? (
      <Button
        size="sm"
        nativeButton={false}
        render={
          <a href={contactHref} rel="noopener noreferrer">
            {t("billing.actions.contactUs")}
          </a>
        }
      />
    ) : (
      <Button
        size="sm"
        type="button"
        onClick={onUpgradeClick}
        disabled={disabled || isEnterprise}
        aria-describedby={disabled ? helperId : undefined}
      >
        {isContactFlow
          ? t("billing.actions.contactUs")
          : t("billing.actions.upgradeToScaleFromOverLimit")}
      </Button>
    );
  return (
    <AlertMessage
      role="alert"
      tone="warning"
      actionAlign="start"
      className="mb-0 rounded-lg px-5 py-4"
      icon={
        <CircleAlertIcon aria-hidden="true" className="mt-px size-5 shrink-0" />
      }
      action={action}
    >
      <p className="font-semibold">{t("billing.overLimit.banner.title")}</p>
      <p>{t("billing.overLimit.banner.body")}</p>
    </AlertMessage>
  );
};
