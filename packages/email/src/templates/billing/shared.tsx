import { translate } from "@runsheet/i18n";
import type { ReactNode } from "react";
import * as React from "react";
import {
  Caption,
  CtaButton,
  Eyebrow,
  FallbackLink,
  MetadataTable,
  Subtitle,
  Title,
} from "../../components";
import { formatDateTime } from "../../format";
import { BaseLayout } from "../../layout/base-layout";
import type { TemplateInput } from "../../schemas";

type TranslateKey = Parameters<typeof translate>[0];
type TranslateValues = Parameters<typeof translate>[1];

export type BillingInterval = "monthly" | "yearly";

export const billingT =
  (locale: TemplateInput<"system.billing.payment_failed.v1">["locale"]) =>
  (key: TranslateKey, values?: TranslateValues) =>
    translate(key, values, locale);

export const formatBillingInterval = (
  interval: BillingInterval,
  locale: TemplateInput<"system.billing.payment_failed.v1">["locale"],
): string =>
  translate(`email.billing.common.interval.${interval}`, undefined, locale);

export const BillingShell = ({
  locale,
  previewText,
  eyebrow,
  title,
  subtitle,
  rows,
  ctaUrl,
  ctaLabel,
  hint,
}: {
  locale: TemplateInput<"system.billing.payment_failed.v1">["locale"];
  previewText: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  rows: Array<{ label: string; value: ReactNode }>;
  ctaUrl: string;
  ctaLabel: string;
  hint: string;
}): React.ReactElement => (
  <BaseLayout locale={locale} previewText={previewText}>
    <Eyebrow>{eyebrow}</Eyebrow>
    <Title>{title}</Title>
    <Subtitle>{subtitle}</Subtitle>
    <MetadataTable rows={rows} />
    <CtaButton href={ctaUrl}>{ctaLabel}</CtaButton>
    <FallbackLink href={ctaUrl} locale={locale} />
    <Caption>{hint}</Caption>
  </BaseLayout>
);

export const periodRow = (
  label: string,
  value: Date | undefined,
  locale: TemplateInput<"system.billing.payment_failed.v1">["locale"],
): { label: string; value: ReactNode } | null =>
  value ? { label, value: formatDateTime(value, locale) } : null;
