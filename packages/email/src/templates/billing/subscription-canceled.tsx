import * as React from "react";
import { previewData } from "../../preview/preview-data";
import type { TemplateInput } from "../../schemas";
import {
  BillingShell,
  billingT,
  formatBillingInterval,
  periodRow,
} from "./shared";

type Props = TemplateInput<"system.billing.subscription_canceled.v1">;

const BillingSubscriptionCanceledEmail = ({
  workspaceName,
  planName,
  billingInterval,
  cancellationEffectiveAt,
  billingSettingsUrl,
  locale,
}: Props): React.ReactElement => {
  const t = billingT(locale);
  return (
    <BillingShell
      locale={locale}
      previewText={t("email.billing.subscriptionCanceled.preview", {
        workspaceName,
      })}
      eyebrow={t("email.billing.subscriptionCanceled.eyebrow")}
      title={t("email.billing.subscriptionCanceled.title")}
      subtitle={t("email.billing.subscriptionCanceled.subtitle", {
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
        periodRow(
          t("email.billing.common.metaCancellationEffective"),
          cancellationEffectiveAt,
          locale,
        ),
      ].filter((row) => row !== null)}
      ctaUrl={billingSettingsUrl}
      ctaLabel={t("email.billing.subscriptionCanceled.cta")}
      hint={t("email.billing.subscriptionCanceled.hint")}
    />
  );
};

BillingSubscriptionCanceledEmail.PreviewProps = {
  ...previewData["system.billing.subscription_canceled.v1"],
  locale: "en" as const,
};

export default BillingSubscriptionCanceledEmail;
