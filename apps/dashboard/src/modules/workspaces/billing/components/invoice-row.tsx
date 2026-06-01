import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import {
  StatusBadge,
  type StatusBadgeTone,
} from "@runsheet/ui/components/data-display/status-badge";
import { DownloadIcon, ExternalLinkIcon } from "lucide-react";
import type { InvoiceRecord } from "@/modules/workspaces/billing/api/use-workspace-billing-invoices";
import { formatBillingDate } from "@/modules/workspaces/billing/lib/format-billing-date";
import { formatPlanPrice } from "@/modules/workspaces/billing/lib/format-plan-price";

type Props = {
  invoice: InvoiceRecord;
};

export const InvoiceRow = ({ invoice }: Props) => {
  const t = useTranslation();
  const dateLabel = formatBillingDate(invoice.createdAt, { compact: true });
  const amountLabel = formatPlanPrice(invoice.amountDueCents, invoice.currency);

  return (
    <li className="flex px-5 py-4 items-center justify-between gap-3 border-b border-border-1 py-3 last:border-b-0">
      <div className="flex min-w-0 flex-col">
        <span className="text-sm font-medium text-text-1">
          {dateLabel ?? t("common.notAvailable")}
        </span>
        <span className="text-xs text-text-3">{amountLabel}</span>
      </div>
      <div className="flex items-center gap-3">
        <StatusBadge
          label={formatStatusText(invoice.status, t)}
          tone={statusBadgeTone(invoice.status)}
          dot={false}
        />
        {invoice.hostedInvoiceUrl ? (
          <a
            href={invoice.hostedInvoiceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs text-text-2 underline-offset-2 hover:underline"
            aria-label={`${t("billing.actions.viewInvoice")} — ${dateLabel ?? ""}`}
          >
            <ExternalLinkIcon aria-hidden="true" className="size-3.5" />
            <span className="sr-only md:not-sr-only">
              {t("billing.actions.viewInvoice")}
            </span>
          </a>
        ) : null}
        {invoice.invoicePdfUrl ? (
          <a
            href={invoice.invoicePdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs text-text-2 underline-offset-2 hover:underline"
            aria-label={`${t("billing.actions.downloadPdf")} — ${dateLabel ?? ""}`}
          >
            <DownloadIcon aria-hidden="true" className="size-3.5" />
            <span className="sr-only md:not-sr-only">
              {t("billing.actions.downloadPdf")}
            </span>
          </a>
        ) : null}
      </div>
    </li>
  );
};

const statusBadgeTone = (status: string): StatusBadgeTone => {
  const normalized = status.toLowerCase();
  if (normalized === "paid") {
    return "success";
  }
  if (normalized === "open" || normalized === "draft") {
    return "neutral";
  }
  if (normalized === "uncollectible") {
    return "danger";
  }
  return "neutral";
};

const INVOICE_STATUS_KEYS: Record<string, TranslationKey> = {
  draft: "billing.invoices.status.draft",
  open: "billing.invoices.status.open",
  paid: "billing.invoices.status.paid",
  uncollectible: "billing.invoices.status.uncollectible",
  void: "billing.invoices.status.void",
};

const formatStatusText = (
  status: string,
  t: ReturnType<typeof useTranslation>,
): string => {
  const key = INVOICE_STATUS_KEYS[status.toLowerCase()];
  return key ? t(key) : status;
};
