import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { CheckCircle2Icon, ScanLineIcon, Undo2Icon } from "lucide-react";
import { formatClock } from "../lib/check-in-format";
import type { CheckInAction } from "../lib/types";

type Props = {
  action: CheckInAction;
  single: boolean;
  activeDateLabel: string;
  timezone: string;
  busy: boolean;
  canPerform: boolean;
  canUndo: boolean;
  onCheckIn: () => void;
  onUndo: () => void;
  onApproveAndCheckIn: () => void;
};

/**
 * Restrained sticky action zone. A checked-in attendee shows a calm status bar
 * with undo; otherwise a single primary action whose label and tone follow the
 * derived state (normal / off-date "anyway" / approve-and-check-in / disabled).
 */
export const CheckInActionBar = ({
  action,
  single,
  activeDateLabel,
  timezone,
  busy,
  canPerform,
  canUndo,
  onCheckIn,
  onUndo,
  onApproveAndCheckIn,
}: Props) => {
  const t = useTranslation();
  const checkInLabel = single
    ? t("events.checkIn.action.checkIn")
    : t("events.checkIn.action.checkInForDate", { date: activeDateLabel });

  if (action.kind === "checked-in") {
    const clock = formatClock(action.at, timezone);
    return (
      <div className="flex items-center gap-2.5 rounded-lg bg-brand-soft px-3 py-2 text-brand-soft-fg">
        <CheckCircle2Icon className="size-5 text-brand" />
        <span className="font-medium text-xs">
          {clock
            ? t("events.checkIn.action.checkedInAt", { time: clock })
            : t("events.checkIn.action.checkedIn")}
        </span>
        <span className="flex-1" />
        {canUndo && (
          <Button variant="outline" size="sm" onClick={onUndo} disabled={busy}>
            <Undo2Icon className="size-3.5" />
            {t("events.checkIn.action.undo")}
          </Button>
        )}
      </div>
    );
  }

  if (action.kind === "disabled") {
    return (
      <Button
        className="w-full text-xs"
        size="default"
        variant="secondary"
        disabled
      >
        {action.reason === "needs-approval"
          ? t("events.checkIn.action.needsApproval")
          : t("events.checkIn.summary.declined")}
      </Button>
    );
  }

  if (action.kind === "approve-and-check-in") {
    return (
      <Button
        className="w-full text-xs"
        size="default"
        onClick={onApproveAndCheckIn}
        disabled={busy || !canPerform}
      >
        {t("events.checkIn.action.approveAndCheckIn")}
      </Button>
    );
  }

  if (action.kind === "check-in-anyway") {
    return (
      <Button
        className="w-full border-status-orange/50 text-xs text-status-orange-fg hover:bg-status-orange-soft"
        size="default"
        variant="outline"
        onClick={onCheckIn}
        disabled={busy || !canPerform}
      >
        {t("events.checkIn.action.checkInAnyway")}
      </Button>
    );
  }

  return (
    <Button
      className="w-full text-xs"
      size="default"
      onClick={onCheckIn}
      disabled={busy || !canPerform}
    >
      <ScanLineIcon className="size-4" />
      {checkInLabel}
    </Button>
  );
};
