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

type Props = TemplateInput<"system.email_change_confirmed.v1">;

const EmailChangeConfirmedEmail = ({
  oldEmail,
  newEmail,
  changedAt,
  ipAddress,
  secureAccountUrl,
  locale,
}: Props): React.ReactElement => {
  const t = (
    key: Parameters<typeof translate>[0],
    values?: Parameters<typeof translate>[1],
  ) => translate(key, values, locale);

  return (
    <BaseLayout
      locale={locale}
      previewText={t("email.emailChangeConfirmed.preview")}
    >
      <Eyebrow>{t("email.emailChangeConfirmed.eyebrow")}</Eyebrow>
      <Title>{t("email.emailChangeConfirmed.title")}</Title>
      <Subtitle>
        {t("email.emailChangeConfirmed.subtitle", { oldEmail, newEmail })}
      </Subtitle>
      <MetadataTable
        rows={[
          {
            label: t("email.emailChangeConfirmed.metaOldEmail"),
            value: oldEmail,
          },
          {
            label: t("email.emailChangeConfirmed.metaNewEmail"),
            value: newEmail,
          },
          {
            label: t("email.emailChangeConfirmed.metaWhen"),
            value: formatDateTime(changedAt, locale),
          },
          {
            label: t("email.emailChangeConfirmed.metaIpAddress"),
            value: ipAddress,
          },
        ]}
      />
      <Callout
        variant="warning"
        heading={t("email.emailChangeConfirmed.calloutHeading")}
      >
        {t("email.emailChangeConfirmed.calloutBody")}
      </Callout>
      <ButtonGroup>
        <InlineCtaButton href={secureAccountUrl} variant="destructive">
          {t("email.emailChangeConfirmed.cta")}
        </InlineCtaButton>
      </ButtonGroup>
    </BaseLayout>
  );
};

EmailChangeConfirmedEmail.PreviewProps = {
  ...previewData["system.email_change_confirmed.v1"],
  locale: "en" as const,
};

export default EmailChangeConfirmedEmail;
