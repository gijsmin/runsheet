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
import { formatShortDate } from "../../format";
import { BaseLayout } from "../../layout/base-layout";
import type { TemplateInput } from "../../schemas";
import { createTranslator } from "../../translate";

type Props = TemplateInput<"event.order_invite.v1">;

const OrderInviteEmail = ({
  recipientName,
  eventName,
  partnerName,
  orderCode,
  deadlineAt,
  instructions,
  portalUrl,
  locale,
}: Props): React.ReactElement => {
  const t = createTranslator(locale);

  const rows = [
    { label: t("email.orderInvite.metaEvent"), value: eventName },
    { label: t("email.orderInvite.metaPartner"), value: partnerName },
    { label: t("email.orderInvite.metaOrder"), value: orderCode },
    ...(deadlineAt
      ? [
          {
            label: t("email.orderInvite.metaDeadline"),
            value: formatShortDate(deadlineAt, locale),
          },
        ]
      : []),
  ];

  return (
    <BaseLayout
      locale={locale}
      previewText={t("email.orderInvite.preview", { eventName })}
      footerBand={<FooterBand>{t("email.orderInvite.hint")}</FooterBand>}
    >
      <Eyebrow>{t("email.orderInvite.eyebrow")}</Eyebrow>
      <Title>{t("email.orderInvite.title", { eventName, orderCode })}</Title>
      <Subtitle>
        {t("email.orderInvite.subtitle", {
          recipientName,
          partnerName,
          eventName,
        })}
      </Subtitle>
      <MetadataTable rows={rows} />
      {instructions ? (
        <Callout heading={t("email.orderInvite.instructionsLabel")}>
          {instructions}
        </Callout>
      ) : null}
      <CtaButton href={portalUrl}>{t("email.orderInvite.cta")}</CtaButton>
      <FallbackLink
        label={t("email.orderInvite.fallback")}
        href={portalUrl}
        locale={locale ?? "en"}
      />
    </BaseLayout>
  );
};

export default OrderInviteEmail;
