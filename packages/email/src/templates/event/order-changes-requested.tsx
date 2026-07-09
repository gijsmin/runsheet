import * as React from "react";
import {
  Callout,
  CtaButton,
  Eyebrow,
  FallbackLink,
  FooterBand,
  MetadataTable,
  Subtitle,
  Title,
} from "../../components";
import { BaseLayout } from "../../layout/base-layout";
import type { TemplateInput } from "../../schemas";
import { createTranslator } from "../../translate";

type Props = TemplateInput<"event.order_changes_requested.v1">;

const OrderChangesRequestedEmail = ({
  recipientName,
  eventName,
  partnerName,
  orderCode,
  message,
  fixCount,
  portalUrl,
  locale,
}: Props): React.ReactElement => {
  const t = createTranslator(locale);

  return (
    <BaseLayout
      locale={locale}
      previewText={t("email.orderChangesRequested.preview")}
      footerBand={
        <FooterBand>{t("email.orderChangesRequested.hint")}</FooterBand>
      }
    >
      <Eyebrow>{t("email.orderChangesRequested.eyebrow")}</Eyebrow>
      <Title>
        {t("email.orderChangesRequested.title", { eventName, orderCode })}
      </Title>
      <Subtitle>
        {t("email.orderChangesRequested.subtitle", {
          recipientName,
          partnerName,
        })}
      </Subtitle>
      <MetadataTable
        rows={[
          { label: t("email.orderInvite.metaEvent"), value: eventName },
          { label: t("email.orderInvite.metaOrder"), value: orderCode },
        ]}
      />
      <Callout heading={t("email.orderChangesRequested.messageLabel")}>
        {message}
      </Callout>
      {fixCount > 0 ? (
        <Subtitle>
          {fixCount === 1
            ? t("email.orderChangesRequested.fixCountOne")
            : t("email.orderChangesRequested.fixCount", {
                count: String(fixCount),
              })}
        </Subtitle>
      ) : null}
      <CtaButton href={portalUrl}>
        {t("email.orderChangesRequested.cta")}
      </CtaButton>
      <FallbackLink
        label={t("email.orderChangesRequested.fallback")}
        href={portalUrl}
        locale={locale ?? "en"}
      />
    </BaseLayout>
  );
};

export default OrderChangesRequestedEmail;
