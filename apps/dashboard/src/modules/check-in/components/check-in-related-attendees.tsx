import { useTranslation } from "@runsheet/i18n";
import { cn } from "@runsheet/ui/lib/utils";
import { ChevronRightIcon } from "lucide-react";
import { formatClock } from "../lib/check-in-format";

export type CheckInRelatedView = {
  id: string;
  name: string;
  guestlistName: string;
  displayId: string;
  checkedIn: boolean;
  checkedInAt: string | null;
  attendingActiveDate: boolean;
};

type Props = {
  related: CheckInRelatedView[];
  single: boolean;
  timezone: string;
  onSelect: (displayId: string) => void;
};

/** Related attendees — clicking a row selects that attendee in the check-in page. */
export const CheckInRelatedAttendees = ({
  related,
  single,
  timezone,
  onSelect,
}: Props) => {
  const t = useTranslation();
  if (related.length === 0) return null;

  return (
    <section className="flex flex-col gap-2">
      <h3 className="flex items-center gap-2 font-semibold text-[10.5px] text-text-2 uppercase tracking-wide">
        {t("events.checkIn.related.title")}
        <span className="rounded bg-surface-3 px-1.5 font-normal text-[10px] text-text-3">
          {related.length}
        </span>
      </h3>
      <div className="flex flex-col gap-1.5">
        {related.map((person) => (
          <button
            key={person.id}
            type="button"
            onClick={() => onSelect(person.displayId)}
            className="flex items-center gap-3 rounded-lg border border-border-1 bg-background px-3 py-2 text-left transition-colors hover:border-brand hover:bg-brand-soft"
          >
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium text-foreground text-[12.5px]">
                {person.name}
              </span>
              <span className="block truncate text-[11px] text-text-3">
                {person.guestlistName} · {person.displayId}
              </span>
            </span>
            <RelatedState person={person} single={single} timezone={timezone} />
            <ChevronRightIcon className="size-4 shrink-0 text-text-3" />
          </button>
        ))}
      </div>
    </section>
  );
};

const RelatedState = ({
  person,
  single,
  timezone,
}: {
  person: CheckInRelatedView;
  single: boolean;
  timezone: string;
}) => {
  const t = useTranslation();
  if (!single && !person.attendingActiveDate) {
    return (
      <span className="text-[11px] text-text-4 italic">
        {t("events.checkIn.related.off")}
      </span>
    );
  }
  if (person.checkedIn) {
    return (
      <span className="flex items-center gap-1 font-semibold text-[11px] text-brand-soft-fg">
        <span className="size-1.5 rounded-full bg-brand" />
        {t("events.checkIn.row.checkedInAt", {
          time: formatClock(person.checkedInAt, timezone),
        })}
      </span>
    );
  }
  return (
    <span className={cn("text-[11px] text-text-3")}>
      {t("events.checkIn.related.notIn")}
    </span>
  );
};
