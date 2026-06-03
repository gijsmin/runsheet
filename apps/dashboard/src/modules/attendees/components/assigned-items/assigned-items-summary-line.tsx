import { useTranslation } from "@runsheet/i18n";
import type { AssignedItemsSummary } from "@/modules/attendees/lib/assigned-items-types";

/**
 * "Showing 6 assigned items · 9 total assigned · 1 pending review" — bold
 * leading counts. `showingPrefix` adds the Items-tab "Showing" lead-in; the
 * Overview omits it. Pending review is hidden when zero.
 */
export const AssignedItemsSummaryLine = ({
  summary,
  showingPrefix = false,
}: {
  summary: AssignedItemsSummary;
  showingPrefix?: boolean | undefined;
}) => {
  const t = useTranslation();
  return (
    <span className="text-[11.5px] text-text-3">
      {showingPrefix ? `${t("attendees.items.summary.showing")} ` : null}
      <Value count={summary.assignedItemCount} label="assignedItems" /> ·{" "}
      <Value count={summary.totalAssigned} label="totalAssigned" />
      {summary.pendingReview > 0 ? (
        <>
          {" "}
          · <Value count={summary.pendingReview} label="pendingReview" />
        </>
      ) : null}
    </span>
  );
};

const Value = ({
  count,
  label,
}: {
  count: number;
  label: "assignedItems" | "totalAssigned" | "pendingReview";
}) => {
  const t = useTranslation();
  const text = t(`attendees.items.summary.${label}`, { count });
  const [first, ...rest] = text.split(" ");
  return (
    <>
      <b className="font-semibold text-text-2">{first}</b> {rest.join(" ")}
    </>
  );
};
