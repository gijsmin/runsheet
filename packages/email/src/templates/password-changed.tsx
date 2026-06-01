import { translate } from "@runsheet/i18n";
import * as React from "react";
import {
  ButtonGroup,
  Callout,
  Eyebrow,
  InlineCtaButton,
  MetadataTable,
  Subtitle,
  Title,
} from "../components";
import { formatDateTime } from "../format";
import { BaseLayout } from "../layout/base-layout";
import { previewData } from "../preview/preview-data";
import type { TemplateInput } from "../schemas";
import { colors } from "../theme";

type Props = TemplateInput<"system.password_changed.v1">;

const PasswordChangedEmail = ({
  accountEmail,
  changedAt,
  where,
  whereNote,
  device,
  ipAddress,
  secureAccountUrl,
  reviewSessionsUrl,
  locale,
}: Props): React.ReactElement => {
  const t = (
    key: Parameters<typeof translate>[0],
    values?: Parameters<typeof translate>[1],
  ) => translate(key, values, locale);

  const whereValue = whereNote ? (
    <>
      {where}
      <span style={{ color: colors.textMuted }}>
        {t("email.passwordChanged.metaWhereNote", { whereNote })}
      </span>
    </>
  ) : (
    where
  );

  return (
    <BaseLayout
      locale={locale}
      previewText={t("email.passwordChanged.preview")}
    >
      <Eyebrow>{t("email.passwordChanged.eyebrow")}</Eyebrow>
      <Title>{t("email.passwordChanged.title")}</Title>
      <Subtitle>{t("email.passwordChanged.subtitle")}</Subtitle>
      <MetadataTable
        rows={[
          {
            label: t("email.passwordChanged.metaAccount"),
            value: accountEmail,
          },
          {
            label: t("email.passwordChanged.metaWhen"),
            value: formatDateTime(changedAt, locale),
          },
          { label: t("email.passwordChanged.metaWhere"), value: whereValue },
          { label: t("email.passwordChanged.metaDevice"), value: device },
          { label: t("email.passwordChanged.metaIpAddress"), value: ipAddress },
        ]}
      />
      <Callout
        variant="warning"
        heading={t("email.passwordChanged.calloutHeading")}
      >
        {t("email.passwordChanged.calloutBody")}
      </Callout>
      <ButtonGroup>
        <InlineCtaButton href={secureAccountUrl} variant="destructive">
          {t("email.passwordChanged.ctaPrimary")}
        </InlineCtaButton>
        <InlineCtaButton href={reviewSessionsUrl} variant="secondary">
          {t("email.passwordChanged.ctaSecondary")}
        </InlineCtaButton>
      </ButtonGroup>
    </BaseLayout>
  );
};

PasswordChangedEmail.PreviewProps = {
  ...previewData["system.password_changed.v1"],
  locale: "en" as const,
};

export default PasswordChangedEmail;
