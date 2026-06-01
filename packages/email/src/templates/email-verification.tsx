import { translate } from "@runsheet/i18n";
import React from "react";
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

type Props = TemplateInput<"system.email_verification.v1">;

const EmailVerificationEmail = ({
  firstName,
  verifyUrl,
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
      previewText={t("email.emailVerification.preview")}
    >
      <Eyebrow>{t("email.emailVerification.eyebrow")}</Eyebrow>
      <Title>{t("email.emailVerification.title")}</Title>
      <Subtitle>
        {t("email.emailVerification.subtitle", { firstName })}
      </Subtitle>
      <CtaButton href={verifyUrl}>{t("email.emailVerification.cta")}</CtaButton>
      <FallbackLink
        href={verifyUrl}
        locale={locale}
        label={t("email.emailVerification.fallbackLinkLabel")}
      />
      <Callout heading={t("email.emailVerification.calloutHeading")}>
        {t("email.emailVerification.calloutBody", { expiresIn })}
      </Callout>
      <Caption>{t("email.emailVerification.hint")}</Caption>
    </BaseLayout>
  );
};

EmailVerificationEmail.PreviewProps = {
  ...previewData["system.email_verification.v1"],
  locale: "en" as const,
};

export default EmailVerificationEmail;
