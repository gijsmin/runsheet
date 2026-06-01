import * as React from "react";
import { previewData } from "../../preview/preview-data";
import type { TemplateInput } from "../../schemas";
import { BillingShell, billingT, formatBillingInterval } from "./shared";

type Props = TemplateInput<"system.billing.payment_succeeded.v1">;

const BillingPaymentSucceededEmail = ({
  workspaceName,
  planName,
  billingInterval,
  amountPaid,
  billingSettingsUrl,
  locale,
}: Props): React.ReactElement => {
  const t = billingT(locale);
  return (
    <BillingShell
      locale={locale}
      previewText={t("email.billing.paymentSucceeded.preview", {
        amountPaid,
      })}
      eyebrow={t("email.billing.paymentSucceeded.eyebrow")}
      title={t("email.billing.paymentSucceeded.title", { planName })}
      subtitle={t("email.billing.paymentSucceeded.subtitle", {
        workspaceName,
      })}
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
        {
          label: t("email.billing.common.metaAmountPaid"),
          value: amountPaid,
        },
      ]}
      ctaUrl={billingSettingsUrl}
      ctaLabel={t("email.billing.common.ctaOpenBilling")}
      hint={t("email.billing.paymentSucceeded.hint")}
    />
  );
};

BillingPaymentSucceededEmail.PreviewProps = {
  ...previewData["system.billing.payment_succeeded.v1"],
  locale: "en" as const,
};

export default BillingPaymentSucceededEmail;
