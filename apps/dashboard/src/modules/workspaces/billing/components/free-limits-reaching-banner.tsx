import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { Button } from "@runsheet/ui/components/ui/button";
import { SparklesIcon } from "lucide-react";

type Props = {
  onUpgradeClick: () => void;
  disabled?: boolean;
  helperId?: string;
};

export const FreeLimitsReachingBanner = ({
  onUpgradeClick,
  disabled = false,
  helperId,
}: Props) => {
  const t = useTranslation();
  return (
    <AlertMessage
      role="status"
      tone="info"
      className="mb-0 rounded-lg px-5 py-4"
      icon={
        <span
          aria-hidden="true"
          className="flex size-7 shrink-0 items-center justify-center rounded-md bg-background/70 text-brand-soft-fg"
        >
          <SparklesIcon className="size-4" />
        </span>
      }
      action={
        <Button
          type="button"
          size="sm"
          onClick={onUpgradeClick}
          disabled={disabled}
          aria-describedby={disabled ? helperId : undefined}
        >
          {t("billing.actions.upgradeToPro")}
        </Button>
      }
    >
      <p className="font-semibold">{t("billing.limitsReaching.title")}</p>
      <p className="opacity-90">{t("billing.limitsReaching.body")}</p>
    </AlertMessage>
  );
};
