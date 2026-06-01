import * as React from "react";
import { previewData } from "../../preview/preview-data";
import type { TemplateInput } from "../../schemas";
import {
  BillingShell,
  billingT,
  formatBillingInterval,
  periodRow,
} from "./shared";

type Props = TemplateInput<"system.billing.subscription_started.v1">;

const BillingSubscriptionStartedEmail = ({
  workspaceName,
  planName,
  billingInterval,
  currentPeriodEnd,
  billingSettingsUrl,
  locale,
}: Props): React.ReactElement => {
  const t = billingT(locale);
  return (
    <BillingShell
      locale={locale}
      previewText={t("email.billing.subscriptionStarted.preview", {
        planName,
      })}
      eyebrow={t("email.billing.subscriptionStarted.eyebrow")}
      title={t("email.billing.subscriptionStarted.title", { planName })}
      subtitle={t("email.billing.subscriptionStarted.subtitle", {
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
          t("email.billing.common.metaCurrentPeriodEnd"),
          currentPeriodEnd,
          locale,
        ),
      ].filter((row) => row !== null)}
      ctaUrl={billingSettingsUrl}
      ctaLabel={t("email.billing.common.ctaOpenBilling")}
      hint={t("email.billing.subscriptionStarted.hint")}
    />
  );
};

BillingSubscriptionStartedEmail.PreviewProps = {
  ...previewData["system.billing.subscription_started.v1"],
  locale: "en" as const,
};

export default BillingSubscriptionStartedEmail;
