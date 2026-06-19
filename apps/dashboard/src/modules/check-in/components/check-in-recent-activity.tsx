import { useTranslation } from "@runsheet/i18n";
import { cn } from "@runsheet/ui/lib/utils";
import {
  ActivityIcon,
  ChevronDownIcon,
  MessageSquareIcon,
  PackageIcon,
  ScanLineIcon,
  Undo2Icon,
} from "lucide-react";
import { formatClock } from "../lib/check-in-format";
import type {
  CheckInActivityEntry,
  CheckInActivityKind,
} from "../api/use-check-in-session-activity";

type Props = {
  entries: CheckInActivityEntry[];
  open: boolean;
  onToggle: () => void;
  timezone: string;
};

const ICONS: Record<CheckInActivityKind, typeof ScanLineIcon> = {
  checkin: ScanLineIcon,
  undo: Undo2Icon,
  issue: PackageIcon,
  "undo-issue": Undo2Icon,
  remark: MessageSquareIcon,
};

/**
 * Collapsible session-local recent-activity strip at the foot of the queue.
 * Confirms actions taken this session; empties on reload (not a persisted feed).
 */
export const CheckInRecentActivity = ({
  entries,
  open,
  onToggle,
  timezone,
}: Props) => {
  const t = useTranslation();
  const latest = entries[0];

  return (
    <div className="flex min-h-0 shrink-0 flex-col border-border-1 border-t bg-surface-2">
      <button
        type="button"
        onClick={onToggle}
        className="flex items-center gap-2 px-4 py-2.5 text-left hover:bg-hover"
      >
        <ActivityIcon className="size-3.5 text-text-3" />
        <span className="font-semibold text-[10px] text-text-3 uppercase tracking-wide">
          {t("events.checkIn.recentActivity.title")}
        </span>
        <span className="flex-1" />
        {latest && !open && (
          <span className="max-w-[180px] truncate text-[10.5px] text-text-3">
            {formatClock(new Date(latest.at).toISOString(), timezone)} ·{" "}
            {latest.text}
          </span>
        )}
        <ChevronDownIcon
          className={cn(
            "size-4 text-text-3 transition-transform",
            open && "rotate-180",
          )}
        />
      </button>
      {open && (
        <div className="max-h-44 overflow-y-auto pb-1.5">
          {entries.length === 0 ? (
            <p className="px-4 py-2 text-[10.5px] text-text-4 italic">
              {t("events.checkIn.recentActivity.empty")}
            </p>
          ) : (
            entries.map((entry) => {
              const Icon = ICONS[entry.kind];
              return (
                <div
                  key={entry.id}
                  className="flex items-center gap-2.5 px-4 py-1.5 text-[11.5px]"
                >
                  <Icon className="size-3.5 shrink-0 text-text-3" />
                  <span className="w-9 shrink-0 text-text-3 tabular-nums">
                    {formatClock(new Date(entry.at).toISOString(), timezone)}
                  </span>
                  <span className="truncate text-text-1">{entry.text}</span>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
