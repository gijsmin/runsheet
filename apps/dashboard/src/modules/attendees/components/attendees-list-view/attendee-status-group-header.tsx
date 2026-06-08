import { useTranslation } from "@runsheet/i18n";
import { StatusCircle } from "@runsheet/ui/components/data-display/status-circle";
import type { DataTableGroupHeaderContext } from "@runsheet/ui/data-table";
import { cn } from "@runsheet/ui/lib/utils";
import { ChevronRightIcon, PlusIcon } from "lucide-react";
import { getAttendeeStatusCircleStatus } from "@/modules/attendees/lib/attendee-status-presentation";
import {
  type AttendeeStatusGroup,
  isRenderedStatus,
} from "@/modules/attendees/lib/status-groups";

/** Pre-shipped status-tint helpers (`packages/ui` v2.5 §4): light status-family
 * background on the group card. */
const STATUS_GROUP_HEADER_CLASS: Record<AttendeeStatusGroup, string> = {
  PENDING: "group-head pending",
  APPROVED: "group-head approved",
  DECLINED: "group-head declined",
};

type AttendeeStatusGroupHeaderProps = {
  context: DataTableGroupHeaderContext;
  canCreate: boolean;
  onCreate: () => void;
};

export const AttendeeStatusGroupHeader = ({
  context,
  canCreate,
  onCreate,
}: AttendeeStatusGroupHeaderProps) => {
  const t = useTranslation();
  const status = isRenderedStatus(context.groupKey)
    ? context.groupKey
    : "PENDING";
  const label =
    typeof context.label === "string" ? context.label : String(context.label);
  const count = context.meta.count ?? 0;

  return (
    <div
      data-slot="attendee-status-group-header"
      data-status={status}
      className={cn(
        "mx-3 my-1 flex h-[34px] min-w-0 items-center rounded-lg pr-2",
        STATUS_GROUP_HEADER_CLASS[status],
      )}
    >
      <button
        type="button"
        aria-expanded={context.collapsible ? context.isExpanded : undefined}
        aria-label={t("attendees.list.groupToggle", { label, count })}
        className="flex h-full min-w-0 flex-1 items-center gap-2 rounded-lg pl-2.5 text-left text-sm outline-none transition-colors hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-brand-soft"
        onClick={context.toggle}
      >
        <ChevronRightIcon
          aria-hidden="true"
          className={cn(
            "size-3.5 shrink-0 text-text-3 transition-transform",
            context.isExpanded && "rotate-90",
          )}
        />
        <StatusCircle
          status={getAttendeeStatusCircleStatus(status)}
          title={label}
          className="shrink-0"
        />
        <span className="min-w-0 truncate font-medium text-[13px] text-foreground">
          {label}
        </span>
        <span className="shrink-0 text-text-3 tabular-nums">· {count}</span>
      </button>
      {canCreate ? (
        <button
          type="button"
          aria-label={t("attendees.actions.newAttendee")}
          className="grid size-[22px] shrink-0 place-items-center rounded-md text-text-3 outline-none transition-colors hover:bg-black/10 hover:text-foreground focus-visible:ring-2 focus-visible:ring-brand-soft"
          onClick={onCreate}
        >
          <PlusIcon aria-hidden="true" className="size-3.5" />
        </button>
      ) : null}
    </div>
  );
};
