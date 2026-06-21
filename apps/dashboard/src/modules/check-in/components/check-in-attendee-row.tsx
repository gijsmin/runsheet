import { useTranslation } from "@runsheet/i18n";
import { StatusBadge } from "@runsheet/ui/components/data-display/status-badge";
import { cn } from "@runsheet/ui/lib/utils";
import { MessageSquareIcon } from "lucide-react";
import { formatClock } from "../lib/check-in-format";
import type { CheckInRowView } from "../lib/types";

type Props = {
  row: CheckInRowView;
  selected: boolean;
  single: boolean;
  timezone: string;
  activeDateLabel: string;
  onSelect: (displayId: string) => void;
};

/** Dense queue row: identity + status, check-in state, and item progress. */
export const CheckInAttendeeRow = ({
  row,
  selected,
  single,
  timezone,
  activeDateLabel,
  onSelect,
}: Props) => {
  const t = useTranslation();
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={() => onSelect(row.displayId)}
      className={cn(
        "relative flex w-full items-center gap-3 border-border-1 border-b px-4 py-2 text-left transition-colors",
        "before:absolute before:inset-y-0 before:left-0 before:w-0.5 before:bg-transparent",
        selected ? "bg-brand-soft before:bg-brand" : "hover:bg-hover",
        row.muted && !selected && "opacity-55",
      )}
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate font-semibold text-foreground text-[12.5px]">
            {row.name}
          </span>
          <span className="shrink-0 rounded bg-surface-3 px-1.5 py-px font-medium font-mono text-[10px] text-text-2">
            {row.displayId}
          </span>
        </div>
        <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-text-3">
          <span
            aria-hidden
            className="size-1.5 shrink-0 rounded-full"
            style={{ backgroundColor: row.guestlistColor ?? "var(--brand)" }}
          />
          <span className="truncate">{row.guestlistName}</span>
          {row.remarkCount > 0 && (
            <span className="flex items-center gap-0.5 text-[10px] text-text-3">
              <MessageSquareIcon className="size-3" />
              {row.remarkCount}
            </span>
          )}
        </div>
      </div>

      <div className="flex shrink-0 flex-col items-end gap-1">
        <CheckInStateLabel
          row={row}
          single={single}
          timezone={timezone}
          activeDateLabel={activeDateLabel}
        />
        {row.attendingActiveDate &&
          row.status !== "DECLINED" &&
          row.items.assigned > 0 && (
            <span className="flex items-center gap-1.5">
              <span
                aria-hidden
                className="h-1 w-7 overflow-hidden rounded-full bg-surface-3"
              >
                <span
                  className="block h-full rounded-full bg-brand"
                  style={{
                    width: `${Math.round((row.items.issued / row.items.assigned) * 100)}%`,
                  }}
                />
              </span>
              <span className="text-[11px] text-text-3 tabular-nums">
                {t("events.checkIn.row.items", {
                  issued: row.items.issued,
                  assigned: row.items.assigned,
                })}
              </span>
            </span>
          )}
      </div>
    </button>
  );
};

const CheckInStateLabel = ({
  row,
  single,
  timezone,
  activeDateLabel,
}: Pick<Props, "row" | "single" | "timezone" | "activeDateLabel">) => {
  const t = useTranslation();
  if (!single && !row.attendingActiveDate) {
    return (
      <span className="text-[10.5px] text-text-4 italic">
        {t("events.checkIn.row.notAttending", { date: activeDateLabel })}
      </span>
    );
  }
  if (row.status === "DECLINED") {
    return (
      <span className="font-semibold text-[10.5px] text-status-red-fg">
        {t("events.checkIn.row.declined")}
      </span>
    );
  }
  if (row.checkedIn) {
    return (
      <span className="flex items-center gap-1 font-semibold text-[11px] text-brand-soft-fg">
        <span className="size-1.5 rounded-full bg-brand" />
        {t("events.checkIn.row.checkedInAt", {
          time: formatClock(row.checkedInAt, timezone),
        })}
      </span>
    );
  }
  if (row.status === "PENDING") {
    return (
      <StatusBadge
        label={t("events.checkIn.row.pending")}
        tone="warning"
        variant="soft"
        dot={false}
      />
    );
  }
  return (
    <span className="text-[11px] text-text-3">
      {t("events.checkIn.row.notCheckedIn")}
    </span>
  );
};
