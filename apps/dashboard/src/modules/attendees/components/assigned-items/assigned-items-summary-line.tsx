import { useTranslation } from "@runsheet/i18n";
import type { AssignedItemsSummary } from "@/modules/attendees/lib/assigned-items-types";

/**
 * "4 accreditation types · 15 assigned" or
 * "Showing 3 of 4 accreditation types · 8 of 15 assigned" — bold leading
 * counts. Pending review is hidden when zero.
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
    : t("attendees.items.summary.accreditationTypes", {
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
          <BoldFirst
            text={t("attendees.items.summary.pendingReview", {
              count: summary.pendingReview,
            })}
          />
        </>
      ) : null}
    </span>
  );
};

const BoldFirst = ({ text }: { text: string }) => {
  const [first, ...rest] = text.split(" ");
  return (
    <>
      <b className="font-semibold text-text-2">{first}</b> {rest.join(" ")}
    </>
  );
};
