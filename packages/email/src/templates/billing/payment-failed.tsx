import * as React from "react";
import { previewData } from "../../preview/preview-data";
import type { TemplateInput } from "../../schemas";
import { BillingShell, billingT, formatBillingInterval } from "./shared";

type Props = TemplateInput<"system.billing.payment_failed.v1">;

const BillingPaymentFailedEmail = ({
  workspaceName,
  planName,
  billingInterval,
  amountDue,
  billingSettingsUrl,
  locale,
}: Props): React.ReactElement => {
  const t = billingT(locale);
  return (
    <BillingShell
      locale={locale}
      previewText={t("email.billing.paymentFailed.preview", { amountDue })}
      eyebrow={t("email.billing.paymentFailed.eyebrow")}
      title={t("email.billing.paymentFailed.title")}
      subtitle={t("email.billing.paymentFailed.subtitle", { workspaceName })}
      rows={[
        {
          label: t("email.billing.common.metaWorkspace"),
          value: workspaceName,
        },
        { label: t("email.billing.common.metaPlan"), value: planName },
        {
          label: t("email.billing.common.metaInterval"),
          value: formatBillingInterval(billingInterval, locale),
        },
        { label: t("email.billing.common.metaAmountDue"), value: amountDue },
      ]}
      ctaUrl={billingSettingsUrl}
      ctaLabel={t("email.billing.paymentFailed.cta")}
      hint={t("email.billing.paymentFailed.hint")}
    />
  );
};

BillingPaymentFailedEmail.PreviewProps = {
  ...previewData["system.billing.payment_failed.v1"],
  locale: "en" as const,
};

export default BillingPaymentFailedEmail;
