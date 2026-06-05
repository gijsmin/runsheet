import { useTranslation } from "@runsheet/i18n";

/** One resolved (date, quantity) line of the pending assignment. */
export type AssignmentSummaryEntry = {
  label: string | null;
  quantity: number;
};

/**
 * Lightweight assignment confirmation — a calm, secondary text block (no
 * saturated background, no card): a single headline plus a muted per-date
 * breakdown and an optional review note. Always reflects the computed specs
 * (total + per-date quantities) passed in by the composer.
 */
export const AssignmentSummary = ({
  itemName,
  entries,
  overflow,
  total,
  requiresReview,
}: {
  itemName: string;
  entries: readonly AssignmentSummaryEntry[];
  overflow: number;
  total: number;
  requiresReview: boolean;
}) => {
  const t = useTranslation();
  const isMulti = entries.length > 1;
  const first = entries[0];
  const headline = isMulti
    ? t("attendees.items.willBeAssignedItem", {
        quantity: total,
        name: itemName,
        suffix: "",
      })
    : t("attendees.items.willBeAssignedItem", {
        quantity: first?.quantity ?? 0,
        name: itemName,
        suffix: first?.label ? ` · ${first.label}` : "",
      });

  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[12px] text-text-2">{headline}</span>
      {isMulti ? (
        <span className="text-[11px] text-text-3">
          {entries
            .map((entry) => `${entry.label} · ${entry.quantity}×`)
            .join("    ")}
          {overflow > 0
            ? `    ${t("attendees.items.previewMore", { count: overflow })}`
            : ""}
        </span>
      ) : null}
      {requiresReview ? (
        <span className="text-[11px] text-text-3">
          {t("attendees.items.requiresReview")}
        </span>
      ) : null}
    </div>
  );
};
