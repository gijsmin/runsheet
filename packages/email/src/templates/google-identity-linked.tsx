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

type Props = TemplateInput<"system.google_identity_linked.v1">;

const GoogleIdentityLinkedEmail = ({
  accountEmail,
  linkedAt,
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
      previewText={t("email.googleIdentityLinked.preview")}
    >
      <Eyebrow>{t("email.googleIdentityLinked.eyebrow")}</Eyebrow>
      <Title>{t("email.googleIdentityLinked.title")}</Title>
      <Subtitle>{t("email.googleIdentityLinked.subtitle")}</Subtitle>
      <MetadataTable
        rows={[
          {
            label: t("email.googleIdentityLinked.metaAccount"),
            value: accountEmail,
          },
          {
            label: t("email.googleIdentityLinked.metaWhen"),
            value: formatDateTime(linkedAt, locale),
          },
          {
            label: t("email.googleIdentityLinked.metaIpAddress"),
            value: ipAddress,
          },
        ]}
      />
      <Callout
        variant="warning"
        heading={t("email.googleIdentityLinked.calloutHeading")}
      >
        {t("email.googleIdentityLinked.calloutBody")}
      </Callout>
      <ButtonGroup>
        <InlineCtaButton href={accountGoogleUrl} variant="secondary">
          {t("email.googleIdentityLinked.cta")}
        </InlineCtaButton>
      </ButtonGroup>
    </BaseLayout>
  );
};

GoogleIdentityLinkedEmail.PreviewProps = {
  ...previewData["system.google_identity_linked.v1"],
  locale: "en" as const,
};

export default GoogleIdentityLinkedEmail;
