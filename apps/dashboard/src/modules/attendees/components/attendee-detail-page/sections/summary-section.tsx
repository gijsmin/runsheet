import { useTranslation } from "@runsheet/i18n";
import { cn } from "@runsheet/ui/lib/utils";
import { BlockHeader, Surface } from "../attendee-detail-page-blocks";
import type {
  AttendeeDetailData,
  LifecycleTone,
} from "../attendee-detail-view-model";

const STATUS_DOT: Record<LifecycleTone, string> = {
  pending: "bg-status-yellow",
  approved: "bg-status-green",
  declined: "bg-status-red",
  issued: "bg-foreground",
  "checked-in": "bg-brand",
};

export const SummarySection = ({
  data,
  className,
}: {
  data: AttendeeDetailData;
  className?: string;
}) => {
  const t = useTranslation();
  return (
    <section className={cn("w-full min-w-0", className)}>
      <BlockHeader title={t("attendees.detail.page.summaryTitle")} />
      <Surface className="py-1">
        {data.summary.map((row) => (
          <div
            key={row.key}
            className="grid grid-cols-[auto_1fr] items-center gap-2.5 px-3.5 py-2 text-xxs [&+&]:border-border-1 [&+&]:border-t"
          >
            <span className="text-text-3">{row.key}</span>
            {row.status ? (
              <span className="inline-flex justify-self-end items-center gap-1.5 font-medium text-foreground">
                <span
                  className={cn("size-2 rounded-full", STATUS_DOT[row.status])}
                />
                {row.value}
              </span>
            ) : (
              <span className="truncate text-right font-medium text-foreground tabular-nums">
                {row.value}
              </span>
            )}
          </div>
        ))}
      </Surface>
    </section>
  );
};
