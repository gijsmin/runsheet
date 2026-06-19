import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { PackageIcon, PlusIcon } from "lucide-react";
import type { CheckInItemsView } from "../lib/check-in-items";
import { CheckInItemRow } from "./check-in-item-row";

type Props = {
  items: CheckInItemsView;
  single: boolean;
  activeDateLabel: string;
  canIssue: boolean;
  canAssign: boolean;
  busy: boolean;
  onIssue: (recordIds: string[]) => void;
  onUndo: (recordIds: string[]) => void;
  onIssueAll: () => void;
  onAddExtra: () => void;
};

/** "Items to issue" for the active date: per-item rows + issue-all / add-extra. */
export const CheckInItemsSection = ({
  items,
  single,
  activeDateLabel,
  canIssue,
  canAssign,
  busy,
  onIssue,
  onUndo,
  onIssueAll,
  onAddExtra,
}: Props) => {
  const t = useTranslation();
  // "Done" = fully-issued rows. A locked (item-pending) row has issuable === 0 but
  // issued === 0, so it must NOT count toward progress.
  const done = items.rows.filter(
    (row) => row.issued > 0 && row.issuable === 0,
  ).length;

  return (
    <section className="flex flex-col gap-2">
      <header className="flex items-center justify-between">
        <h3 className="font-semibold text-[10.5px] text-text-2 uppercase tracking-wide">
          {t("events.checkIn.items.title")}
        </h3>
        {items.rows.length > 0 && (
          <span className="text-[10px] text-text-3 tabular-nums">
            {done}/{items.rows.length}
          </span>
        )}
      </header>

      {items.rows.length === 0 ? (
        <div className="flex flex-col items-center gap-1 rounded-lg border border-border-1 bg-surface-2 px-3 py-6 text-center">
          <PackageIcon className="size-5 text-text-3" />
          <p className="font-medium text-[12.5px] text-text-2">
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
              busy={busy}
              onIssue={onIssue}
              onUndo={onUndo}
            />
          ))}
          <div className="flex items-center gap-2 border-border-1 border-t bg-surface-2 px-3 py-2">
            {canAssign && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onAddExtra}
                disabled={busy}
              >
                <PlusIcon className="size-3.5" />
                {t("events.checkIn.items.addExtra")}
              </Button>
            )}
            <span className="flex-1" />
            {items.issuableTotal > 0 && canIssue && (
              <Button
                variant="outline"
                size="sm"
                onClick={onIssueAll}
                disabled={busy}
              >
                {t("events.checkIn.items.issueAll", {
                  count: items.issuableTotal,
                })}
              </Button>
            )}
          </div>
        </div>
      )}

      {items.otherDateCount > 0 && (
        <div className="flex items-center gap-2 text-[10.5px] text-text-3">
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
