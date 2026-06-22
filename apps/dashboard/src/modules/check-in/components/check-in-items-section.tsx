import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { PackageIcon, PlusIcon } from "lucide-react";
import { useState } from "react";
import type { AssignSpec } from "@/modules/attendees/lib/assigned-items-orchestration";
import type { AssignableItemOption } from "@/modules/attendees/lib/assigned-items-types";
import type { CheckInItemsView } from "../lib/check-in-items";
import { CheckInAddItemInline } from "./check-in-add-item-inline";
import { CheckInItemRow } from "./check-in-item-row";

type Props = {
  items: CheckInItemsView;
  single: boolean;
  activeDateLabel: string;
  canIssue: boolean;
  /** `item.approve` (attendee-gated) — enables "Approve & issue" for pending copies. */
  canApprove: boolean;
  canAssign: boolean;
  busy: boolean;
  /** Inline-assign wiring (reuses the shared assign action). */
  eligibleItems: readonly AssignableItemOption[];
  activeDateId: string | null;
  canApproveItems: boolean;
  assignBusy: boolean;
  onAssign: (specs: AssignSpec[]) => Promise<boolean>;
  onApproveAndIssue: (ids: {
    approveIds: string[];
    issueIds: string[];
  }) => void;
  onUndo: (recordIds: string[]) => void;
};

/** "Items to issue" for the active date: per-item rows + issue-all / inline add. */
export const CheckInItemsSection = ({
  items,
  single,
  activeDateLabel,
  canIssue,
  canApprove,
  canAssign,
  busy,
  eligibleItems,
  activeDateId,
  canApproveItems,
  assignBusy,
  onAssign,
  onApproveAndIssue,
  onUndo,
}: Props) => {
  const t = useTranslation();
  const [adding, setAdding] = useState(false);
  // "Done" = fully-issued rows. A locked (pending/revoked) or still-pending row
  // has issuable === 0 but is not complete, so it must NOT count toward progress.
  const done = items.rows.filter(
    (row) => row.issued > 0 && row.issuable === 0 && row.pending === 0,
  ).length;
  // Denominator = rows that can ever reach "done" (have issued/issuable/pending
  // copies). Permanently-locked rows (revoked-only) are excluded so the counter
  // can actually reach N/N instead of stalling below it.
  const trackable = items.rows.filter(
    (row) => row.issued > 0 || row.issuable > 0 || row.pending > 0,
  ).length;
  // Bulk "Issue all" folds pending copies in as approve-&-issue targets when the
  // operator can approve them.
  const bulkApproveIds = canApprove ? items.pendingRecordIds : [];
  const bulkIssueIds = [...items.issuableRecordIds, ...bulkApproveIds];

  return (
    <section className="flex flex-col gap-2">
      <header className="flex items-center justify-between">
        <h3 className="font-semibold text-xxs text-text-2 uppercase tracking-wide">
          {t("events.checkIn.items.title")}
        </h3>
        {trackable > 0 && (
          <span className="text-xxs text-text-3 tabular-nums">
            {done}/{trackable}
          </span>
        )}
      </header>

      {items.rows.length === 0 ? (
        <div className="flex flex-col items-center gap-1 rounded-lg border border-border-1 bg-surface-2 px-3 py-6 text-center">
          <PackageIcon className="size-5 text-text-3" />
          <p className="font-medium text-xs text-text-2">
            {single
              ? t("events.checkIn.items.empty")
              : t("events.checkIn.items.emptyForDate", {
                  date: activeDateLabel,
                })}
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-border-1 bg-background">
          {items.rows.map((row) => (
            <CheckInItemRow
              key={row.groupKey}
              row={row}
              single={single}
              activeDateLabel={activeDateLabel}
              canIssue={canIssue}
              canApprove={canApprove}
              busy={busy}
              onApproveAndIssue={onApproveAndIssue}
              onUndo={onUndo}
            />
          ))}
          <div className="bg-surface-2 px-3 py-2.5">
            {adding ? (
              <CheckInAddItemInline
                eligibleItems={eligibleItems}
                activeDateId={activeDateId}
                canApproveItems={canApproveItems}
                busy={assignBusy}
                onAssign={onAssign}
                onClose={() => setAdding(false)}
              />
            ) : (
              <div className="flex items-center gap-2">
                {canAssign && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setAdding(true)}
                    disabled={busy}
                    className="border-border-2 border-dashed bg-transparent text-brand shadow-none hover:border-brand/40 hover:bg-brand-soft/40 hover:text-brand-hover"
                  >
                    <PlusIcon className="size-3.5" />
                    {t("events.checkIn.items.addExtra")}
                  </Button>
                )}
                <span className="flex-1" />
                {bulkIssueIds.length > 0 && canIssue && (
                  <Button
                    size="sm"
                    onClick={() =>
                      onApproveAndIssue({
                        approveIds: bulkApproveIds,
                        issueIds: bulkIssueIds,
                      })
                    }
                    disabled={busy}
                  >
                    {bulkApproveIds.length > 0
                      ? t("events.checkIn.items.approveAndIssueAll", {
                          count: bulkIssueIds.length,
                        })
                      : t("events.checkIn.items.issueAll", {
                          count: bulkIssueIds.length,
                        })}
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {items.otherDateCount > 0 && (
        <div className="flex items-center gap-2 text-xxs text-text-3">
          <span className="h-px flex-1 bg-border-1" />
          {t("events.checkIn.items.otherDates", {
            count: items.otherDateCount,
          })}
          <span className="h-px flex-1 bg-border-1" />
        </div>
      )}
    </section>
  );
};
