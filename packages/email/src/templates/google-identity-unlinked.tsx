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

type Props = TemplateInput<"system.google_identity_unlinked.v1">;

const GoogleIdentityUnlinkedEmail = ({
  accountEmail,
  unlinkedAt,
  ipAddress,
  accountGoogleUrl,
  locale,
}: Props): React.ReactElement => {
  const t = (
    key: Parameters<typeof translate>[0],
    values?: Parameters<typeof translate>[1],
  ) => translate(key, values, locale);

  return (
    <BaseLayout
      locale={locale}
      previewText={t("email.googleIdentityUnlinked.preview")}
    >
      <Eyebrow>{t("email.googleIdentityUnlinked.eyebrow")}</Eyebrow>
      <Title>{t("email.googleIdentityUnlinked.title")}</Title>
      <Subtitle>{t("email.googleIdentityUnlinked.subtitle")}</Subtitle>
      <MetadataTable
        rows={[
          {
            label: t("email.googleIdentityUnlinked.metaAccount"),
            value: accountEmail,
          },
          {
            label: t("email.googleIdentityUnlinked.metaWhen"),
            value: formatDateTime(unlinkedAt, locale),
          },
          {
            label: t("email.googleIdentityUnlinked.metaIpAddress"),
            value: ipAddress,
          },
        ]}
      />
      <Callout
        variant="warning"
        heading={t("email.googleIdentityUnlinked.calloutHeading")}
      >
        {t("email.googleIdentityUnlinked.calloutBody")}
      </Callout>
      <ButtonGroup>
        <InlineCtaButton href={accountGoogleUrl} variant="secondary">
          {t("email.googleIdentityUnlinked.cta")}
        </InlineCtaButton>
      </ButtonGroup>
    </BaseLayout>
  );
};

GoogleIdentityUnlinkedEmail.PreviewProps = {
  ...previewData["system.google_identity_unlinked.v1"],
  locale: "en" as const,
};

export default GoogleIdentityUnlinkedEmail;
