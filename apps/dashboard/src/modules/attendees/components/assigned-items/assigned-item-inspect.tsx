import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { DownloadIcon } from "lucide-react";
import { type ReactNode, useState } from "react";
import { AssignedItemGlyph } from "@/modules/attendees/components/assigned-items/assigned-item-glyph";
import { AssignedItemStatusDot } from "@/modules/attendees/components/assigned-items/assigned-item-status";
import { ResponsiveModal } from "@/modules/attendees/components/assigned-items/responsive-modal";
import { INSPECT_COPY_PREVIEW_CAP } from "@/modules/attendees/lib/assigned-items-constants";
import {
  formatInspectIssuedSuffix,
  formatRowDateLabel,
  formatShortDate,
  formatStatusSubline,
} from "@/modules/attendees/lib/assigned-items-display";
import type {
  AssignedItemCopy,
  AssignedItemGroupRow,
  AssignedItemsCapabilities,
} from "@/modules/attendees/lib/assigned-items-types";

/**
 * Read-only inspection of one grouped assignment (matches the inspect designs).
 * Single quantity shows a key/value summary; quantity > 1 also lists the
 * individual copies. No edit/more actions, no IDs/codes/barcodes. Issue and
 * download details render only when the matching capability is on and real
 * data exists.
 */
export const AssignedItemInspect = ({
  row,
  open,
  onOpenChange,
  capabilities,
  timezone,
  onDownloadAll,
  onDownloadCopy,
}: {
  row: AssignedItemGroupRow | null;
  open: boolean;
  onOpenChange: (next: boolean) => void;
  capabilities: AssignedItemsCapabilities;
  timezone: string;
  onDownloadAll?: ((row: AssignedItemGroupRow) => void) | undefined;
  onDownloadCopy?: ((copyId: string) => void) | undefined;
}) => {
  const t = useTranslation();
  const [showAll, setShowAll] = useState(false);

  if (!row) return null;

  const dateLabel = formatRowDateLabel(row, timezone);
  const description = row.item.description?.trim();
  const isMultiple = row.quantity > 1;
  const issue = capabilities.issuingEnabled ? row.issueSummary : null;
  const issuedSuffix = formatInspectIssuedSuffix(row, capabilities, t);
  const canDownload = capabilities.downloadEnabled && row.downloadableSummary;

  // Oldest-first for stable "01, 02 …" numbering.
  const orderedCopies = [...row.copies].sort((a, b) =>
    a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0,
  );
  const visibleCopies = showAll
    ? orderedCopies
    : orderedCopies.slice(0, INSPECT_COPY_PREVIEW_CAP);

  const ariaTitle = `${row.quantity}× ${row.item.name}`;

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      ariaTitle={ariaTitle}
      className="sm:max-w-[440px]"
    >
      <div className="flex items-start gap-3 border-border-1 border-b p-4">
        <AssignedItemGlyph
          icon={row.item.icon}
          color={row.item.color}
          size={30}
        />
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-baseline gap-1.5">
            <span className="font-medium text-foreground text-sm">
              {row.quantity}× {row.item.name}
            </span>
            {dateLabel ? (
              <>
                <span className="text-text-4" aria-hidden>
                  ·
                </span>
                <span className="text-text-2 text-sm">{dateLabel}</span>
              </>
            ) : null}
          </div>
          <div className="mt-0.5 text-[11px] text-text-3">
            <span className="font-medium text-text-2">{row.item.category}</span>
            {description ? ` · ${description}` : null}
          </div>
          <div className="mt-1.5 flex items-center gap-1.5">
            <AssignedItemStatusDot status={row.statusSummary.dominant} />
            <span className="text-text-4" aria-hidden>
              ·
            </span>
            <span className="text-[11.5px] text-text-3">
              {formatStatusSubline(row, capabilities, timezone, t)}
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-px p-4">
        <KeyValue
          label={t("attendees.items.inspectAssigned")}
          // The row label already reads "Assigned", so the value omits it and
          // shows just "{date}" or "{date} by {name}" (design inspect).
          value={
            row.assignedByName
              ? `${formatShortDate(row.createdAt, timezone)} ${t(
                  "attendees.items.subline.byName",
                  { name: row.assignedByName },
                )}`
              : formatShortDate(row.createdAt, timezone)
          }
        />
        <KeyValue
          label={t("attendees.items.inspectUpdated")}
          value={formatShortDate(row.updatedAt, timezone)}
        />
        <KeyValue
          label={t("attendees.items.inspectStatus")}
          value={
            <span className="inline-flex items-center gap-1.5">
              <AssignedItemStatusDot status={row.statusSummary.dominant} />
              {issuedSuffix ? (
                <>
                  <span className="text-text-4" aria-hidden>
                    ·
                  </span>
                  <span className="font-normal text-text-3">
                    {issuedSuffix}
                  </span>
                </>
              ) : null}
            </span>
          }
        />
        {/* Single-copy groups show the issue detail in its own row; multi-copy
            groups fold the count into Status above. */}
        {!isMultiple && issue?.latest ? (
          <KeyValue
            label={t("attendees.items.inspectIssued")}
            value={`${formatShortDate(issue.latest.issuedAt, timezone)} ${t(
              "attendees.items.subline.byName",
              { name: issue.latest.issuedByName },
            )}`}
          />
        ) : null}
      </div>

      {isMultiple ? (
        <div className="border-border-1 border-t px-4 py-3">
          <div className="mb-2.5 flex items-center gap-2 font-medium text-[13px] text-text-2">
            {t("attendees.items.inspectIndividual")}
            <span className="inline-grid h-[18px] min-w-[18px] place-items-center rounded-full bg-surface-3 px-1.5 font-mono text-[10.5px] text-text-3 tabular-nums">
              {row.quantity}
            </span>
          </div>
          <ul className="flex flex-col gap-2">
            {visibleCopies.map((copy, index) => (
              <CopyRow
                key={copy.id}
                index={index + 1}
                copy={copy}
                timezone={timezone}
                capabilities={capabilities}
                onDownload={
                  onDownloadCopy ? () => onDownloadCopy(copy.id) : undefined
                }
              />
            ))}
          </ul>
          {orderedCopies.length > visibleCopies.length ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="mt-1.5"
              onClick={() => setShowAll(true)}
            >
              {t("attendees.items.inspectShowMore")}
            </Button>
          ) : null}
        </div>
      ) : null}

      <div className="flex items-center justify-between gap-2 border-border-1 border-t p-3">
        {canDownload && onDownloadAll ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onDownloadAll(row)}
          >
            <DownloadIcon className="size-3.5" aria-hidden />
            {isMultiple
              ? t("attendees.items.downloadAll")
              : t("attendees.items.downloadTicket")}
          </Button>
        ) : (
          <span />
        )}
        <Button type="button" size="sm" onClick={() => onOpenChange(false)}>
          {t("attendees.items.inspectClose")}
        </Button>
      </div>
    </ResponsiveModal>
  );
};

const KeyValue = ({ label, value }: { label: string; value: ReactNode }) => (
  <div className="flex items-center justify-between gap-4 py-1.5 text-sm">
    <span className="text-text-3">{label}</span>
    <span className="text-right font-medium text-foreground">{value}</span>
  </div>
);

const CopyRow = ({
  index,
  copy,
  timezone,
  capabilities,
  onDownload,
}: {
  index: number;
  copy: AssignedItemCopy;
  timezone: string;
  capabilities: AssignedItemsCapabilities;
  onDownload?: (() => void) | undefined;
}) => {
  const t = useTranslation();
  const issue = capabilities.issuingEnabled ? copy.issue : null;
  const canDownload =
    capabilities.downloadEnabled && copy.downloadable?.available;
  const subline = issue
    ? t("attendees.items.subline.issuedBy", {
        date: formatShortDate(issue.issuedAt, timezone),
        name: issue.issuedByName,
      })
    : copy.assignedByName
      ? t("attendees.items.subline.byName", { name: copy.assignedByName })
      : null;
  return (
    <li className="flex items-start gap-2.5 text-[12px]">
      <span className="mt-px font-mono text-text-3 tabular-nums">
        {String(index).padStart(2, "0")}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <AssignedItemStatusDot status={copy.status} />
          <span className="flex-1" />
          {canDownload && onDownload ? (
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={onDownload}
              className="h-[26px] text-text-2"
            >
              {t("attendees.items.download")}
            </Button>
          ) : null}
        </div>
        {subline ? (
          <p className="mt-0.5 truncate text-text-3">{subline}</p>
        ) : null}
      </div>
    </li>
  );
};
