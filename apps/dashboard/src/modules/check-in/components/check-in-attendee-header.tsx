import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { cn } from "@runsheet/ui/lib/utils";
import { ExternalLinkIcon, MoreHorizontalIcon } from "lucide-react";
import { formatClock } from "../lib/check-in-format";
import type { CheckInAttendeeStatus, CheckInDetailState } from "../lib/types";

type SummaryCounts = {
  issued: number;
  assigned: number;
  remarkCount: number;
  relatedCount: number;
};

type Props = {
  name: string;
  displayId: string;
  guestlistName: string;
  guestlistColor: string | null;
  status: CheckInAttendeeStatus;
  detail: CheckInDetailState;
  timezone: string;
  counts: SummaryCounts;
  onOpenDetail: () => void;
};

/** Detail-pane header: identity + a compact operational summary line. */
export const CheckInAttendeeHeader = ({
  name,
  displayId,
  guestlistName,
  guestlistColor,
  status,
  detail,
  timezone,
  counts,
  onOpenDetail,
}: Props) => {
  const t = useTranslation();
  return (
    <div className="flex items-start gap-3">
      <div className="min-w-0 flex-1">
        <h2 className="truncate font-semibold text-[16px] text-foreground xl:text-[18px]">
          {name}
        </h2>
        <div className="mt-1.5 flex items-center gap-2">
          <span className="rounded-md border border-border-1 bg-background px-1.5 py-0.5 font-medium font-mono text-text-2 text-xs">
            {displayId}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-md border border-border-1 bg-background px-2 py-0.5 font-medium text-text-2 text-xs">
            <span
              aria-hidden
              className="size-1.5 rounded-full"
              style={{ backgroundColor: guestlistColor ?? "var(--brand)" }}
            />
            {guestlistName}
          </span>
        </div>
        <SummaryLine
          status={status}
          detail={detail}
          timezone={timezone}
          counts={counts}
        />
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <Button
          variant="outline"
          size="icon-sm"
          onClick={onOpenDetail}
          aria-label={t("events.checkIn.info.openDetail")}
          title={t("events.checkIn.info.openDetail")}
        >
          <ExternalLinkIcon className="size-3.5" />
        </Button>
        <Button
          variant="outline"
          size="icon-sm"
          aria-label={t("events.checkIn.info.more")}
          disabled
        >
          <MoreHorizontalIcon className="size-3.5" />
        </Button>
      </div>
    </div>
  );
};

const SummaryLine = ({
  status,
  detail,
  timezone,
  counts,
}: Pick<Props, "status" | "detail" | "timezone" | "counts">) => {
  const t = useTranslation();
  const state = primaryState(t, status, detail, timezone);
  const parts = [
    t("events.checkIn.summary.issued", {
      issued: counts.issued,
      assigned: counts.assigned,
    }),
  ];
  if (counts.remarkCount > 0) {
    parts.push(
      counts.remarkCount === 1
        ? t("events.checkIn.summary.remarkOne", { count: counts.remarkCount })
        : t("events.checkIn.summary.remarks", { count: counts.remarkCount }),
    );
  }
  if (counts.relatedCount > 0) {
    parts.push(
      t("events.checkIn.summary.related", { count: counts.relatedCount }),
    );
  }
  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11.5px] text-text-3">
      <span className={cn("font-semibold", state.tone)}>{state.label}</span>
      <span className="text-text-4">·</span>
      <span>{parts.join(" · ")}</span>
    </div>
  );
};

const primaryState = (
  t: ReturnType<typeof useTranslation>,
  status: CheckInAttendeeStatus,
  detail: CheckInDetailState,
  timezone: string,
): { label: string; tone: string } => {
  if (detail.checkedIn) {
    return {
      label: t("events.checkIn.summary.checkedIn", {
        time: formatClock(detail.checkedInAt, timezone),
      }),
      tone: "text-brand-soft-fg",
    };
  }
  if (status === "DECLINED") {
    return {
      label: t("events.checkIn.summary.declined"),
      tone: "text-status-red-fg",
    };
  }
  if (status === "PENDING") {
    return {
      label: t("events.checkIn.summary.pending"),
      tone: "text-status-orange-fg",
    };
  }
  return {
    label: t("events.checkIn.summary.notCheckedIn"),
    tone: "text-text-2",
  };
};
