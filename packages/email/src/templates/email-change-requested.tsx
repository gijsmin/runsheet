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
import { createTranslator } from "../translate";

type Props = TemplateInput<"system.email_change_requested.v1">;

const EmailChangeRequestedEmail = ({
  oldEmail,
  newEmail,
  requestedAt,
  expiresAt,
  cancelUrl,
  ipAddress,
  locale,
}: Props): React.ReactElement => {
  const t = createTranslator(locale);

  return (
    <BaseLayout
      locale={locale}
      previewText={t("email.emailChangeRequested.preview")}
    >
      <Eyebrow>{t("email.emailChangeRequested.eyebrow")}</Eyebrow>
      <Title>{t("email.emailChangeRequested.title")}</Title>
      <Subtitle>
        {t("email.emailChangeRequested.subtitle", { oldEmail, newEmail })}
      </Subtitle>
      <MetadataTable
        rows={[
          {
            label: t("email.emailChangeRequested.metaOldEmail"),
            value: oldEmail,
          },
          {
            label: t("email.emailChangeRequested.metaNewEmail"),
            value: newEmail,
          },
          {
            label: t("email.emailChangeRequested.metaRequestedAt"),
            value: formatDateTime(requestedAt, locale),
          },
          {
            label: t("email.emailChangeRequested.metaExpiresAt"),
            value: formatDateTime(expiresAt, locale),
          },
          {
            label: t("email.emailChangeRequested.metaIpAddress"),
            value: ipAddress,
          },
        ]}
      />
      <Callout
        variant="warning"
        heading={t("email.emailChangeRequested.calloutHeading")}
      >
        {t("email.emailChangeRequested.calloutBody")}
      </Callout>
      <ButtonGroup>
        <InlineCtaButton href={cancelUrl} variant="destructive">
          {t("email.emailChangeRequested.cta")}
        </InlineCtaButton>
      </ButtonGroup>
    </BaseLayout>
  );
};

EmailChangeRequestedEmail.PreviewProps = {
  ...previewData["system.email_change_requested.v1"],
  locale: "en" as const,
};

export default EmailChangeRequestedEmail;
