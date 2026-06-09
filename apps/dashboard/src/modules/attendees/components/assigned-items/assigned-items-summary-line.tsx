import { useTranslation } from "@runsheet/i18n";
import type { AssignedItemsSummary } from "@/modules/attendees/lib/assigned-items-types";

/**
 * "4 item types · 15 assigned" or
 * "Showing 3 of 4 item types · 8 of 15 assigned" — bold leading counts.
 * Pending review is hidden when zero.
 */
export const AssignedItemsSummaryLine = ({
  summary,
  showingPrefix = false,
}: {
  summary: AssignedItemsSummary;
  showingPrefix?: boolean | undefined;
}) => {
  const t = useTranslation();
  const typeText = summary.filtered
    ? t("attendees.items.summary.filteredTypes", {
        visible: summary.visibleTypes,
        total: summary.totalTypes,
      })
    : t("attendees.items.summary.itemTypes", {
        count: summary.totalTypes,
      });
  const assignedText = summary.filtered
    ? t("attendees.items.summary.filteredAssigned", {
        visible: summary.visibleAssigned,
        total: summary.totalAssigned,
      })
    : t("attendees.items.summary.assigned", {
        count: summary.totalAssigned,
      });
  return (
    <span className="text-[11.5px] text-text-3">
      {showingPrefix && summary.filtered
        ? `${t("attendees.items.summary.showing")} `
        : null}
      <BoldFirst text={typeText} /> · <BoldFirst text={assignedText} />
      {summary.pendingReview > 0 ? (
        <>
          {" "}
          ·{" "}
          <span className="text-status-yellow-fg">
            <BoldFirst
              text={t("attendees.items.summary.pendingReview", {
                count: summary.pendingReview,
              })}
              tone="text-status-yellow-fg"
            />
          </span>
        </>
      ) : null}
    </span>
  );
};

const BoldFirst = ({
  text,
  tone = "text-text-2",
}: {
  text: string;
  tone?: string;
}) => {
  const [first, ...rest] = text.split(" ");
  return (
    <>
      <b className={`font-semibold ${tone}`}>{first}</b> {rest.join(" ")}
    </>
  );
};
