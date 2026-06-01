import * as React from "react";
import { previewData } from "../../preview/preview-data";
import type { TemplateInput } from "../../schemas";
import { BillingShell, billingT, periodRow } from "./shared";

type Props = TemplateInput<"system.billing.trial_ending.v1">;

const BillingTrialEndingEmail = ({
  workspaceName,
  planName,
  trialEndsAt,
  billingSettingsUrl,
  locale,
}: Props): React.ReactElement => {
  const t = billingT(locale);
  return (
    <BillingShell
      locale={locale}
      previewText={t("email.billing.trialEnding.preview", { workspaceName })}
      eyebrow={t("email.billing.trialEnding.eyebrow")}
      title={t("email.billing.trialEnding.title")}
      subtitle={t("email.billing.trialEnding.subtitle")}
      rows={[
        {
          label: t("email.billing.common.metaWorkspace"),
          value: workspaceName,
        },
        { label: t("email.billing.common.metaPlan"), value: planName },
        periodRow(t("email.billing.common.metaTrialEnds"), trialEndsAt, locale),
      ].filter((row) => row !== null)}
      ctaUrl={billingSettingsUrl}
      ctaLabel={t("email.billing.common.ctaOpenBilling")}
      hint={t("email.billing.trialEnding.hint")}
    />
  );
};

BillingTrialEndingEmail.PreviewProps = {
  ...previewData["system.billing.trial_ending.v1"],
  locale: "en" as const,
};

export default BillingTrialEndingEmail;
