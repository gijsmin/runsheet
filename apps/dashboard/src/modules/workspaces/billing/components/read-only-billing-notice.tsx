import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";

type Props = {
  /** Used to wire aria-describedby from the disabled action buttons. */
  helperId: string;
};

export const ReadOnlyBillingNotice = ({ helperId }: Props) => {
  const t = useTranslation();
  return (
    <AlertMessage id={helperId} role="status" tone="info" className="mb-0">
      <p>{t("billing.readonly.helper")}</p>
    </AlertMessage>
  );
};
