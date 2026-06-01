import { translate } from "@runsheet/i18n";
import * as React from "react";
import {
  Callout,
  Caption,
  CtaButton,
  Eyebrow,
  FallbackLink,
  Subtitle,
  Title,
} from "../components";
import { formatRelativeDuration } from "../format";
import { BaseLayout } from "../layout/base-layout";
import { previewData } from "../preview/preview-data";
import type { TemplateInput } from "../schemas";

type Props = TemplateInput<"system.forgot_password.v1">;

const ForgotPasswordEmail = ({
  maskedEmail,
  resetUrl,
  expiresAt,
  locale,
}: Props): React.ReactElement => {
  const t = (
    key: Parameters<typeof translate>[0],
    values?: Parameters<typeof translate>[1],
  ) => translate(key, values, locale);
  const expiresIn = formatRelativeDuration(expiresAt, locale);
  return (
    <BaseLayout
      locale={locale}
      previewText={t("email.forgotPassword.preview", { expiresIn })}
    >
      <Eyebrow>{t("email.forgotPassword.eyebrow")}</Eyebrow>
      <Title>{t("email.forgotPassword.title")}</Title>
      <Subtitle>{t("email.forgotPassword.subtitle", { maskedEmail })}</Subtitle>
      <CtaButton href={resetUrl}>{t("email.forgotPassword.cta")}</CtaButton>
      <FallbackLink
        href={resetUrl}
        locale={locale}
        label={t("email.forgotPassword.fallbackLinkLabel")}
      />
      <Callout
        variant="warning"
        heading={t("email.forgotPassword.calloutHeading")}
      >
        {t("email.forgotPassword.calloutBody", { expiresIn })}
      </Callout>
      <Caption>{t("email.forgotPassword.hint")}</Caption>
    </BaseLayout>
  );
};

ForgotPasswordEmail.PreviewProps = {
  ...previewData["system.forgot_password.v1"],
  locale: "en" as const,
};

export default ForgotPasswordEmail;
