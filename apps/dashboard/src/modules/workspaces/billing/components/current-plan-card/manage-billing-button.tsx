import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { CreditCardIcon, ExternalLinkIcon } from "lucide-react";

export const ManageBillingButton = ({
  disabled,
  helperId,
  managing,
  onClick,
  size,
  className,
}: {
  disabled: boolean;
  helperId: string | undefined;
  managing: boolean;
  onClick: () => void;
  size?: "sm" | undefined;
  className?: string | undefined;
}) => {
  const t = useTranslation();
  return (
    <Button
      type="button"
      variant="outline"
      size={size}
      className={className}
      onClick={onClick}
      disabled={disabled}
      aria-describedby={helperId}
      aria-label={`${t("billing.actions.manageBilling")} ${t("billing.card.statusLabel")}`}
    >
      {managing ? (
        <Spinner data-icon="inline-start" />
      ) : (
        <CreditCardIcon
          data-icon="inline-start"
          aria-hidden="true"
          className="size-4"
        />
      )}
      {t("billing.actions.manageBilling")}
      <ExternalLinkIcon
        data-icon="inline-end"
        aria-hidden="true"
        className="size-3"
      />
    </Button>
  );
};
