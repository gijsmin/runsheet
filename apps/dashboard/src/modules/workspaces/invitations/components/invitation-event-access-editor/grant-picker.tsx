import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { PlusIcon } from "lucide-react";
import { useMemo } from "react";
import { CompactSelect } from "@/components/drawer/drawer-section";
import type {
  DrawerRoleOption,
  EventAccessPagination,
  EventOption,
} from "@/modules/workspaces/invitations/components/invitation-event-access-editor/types";

export const InvitationEventGrantPicker = ({
  availableEvents,
  pickerEvents,
  eventRoles,
  pickerEventId,
  selectedRoleId,
  selectedRoleLabel,
  busy,
  eventPagination,
  onChangeEvent,
  onChangeRole,
  onAddGrant,
}: {
  availableEvents: readonly EventOption[];
  pickerEvents: readonly EventOption[];
  eventRoles: readonly DrawerRoleOption[];
  pickerEventId: string;
  selectedRoleId: string;
  selectedRoleLabel: string;
  busy: boolean | undefined;
  eventPagination: EventAccessPagination;
  onChangeEvent: (eventId: string) => void;
  onChangeRole: (roleId: string) => void;
  onAddGrant: () => void;
}) => {
  const t = useTranslation();
  const eventOptionsById = useMemo(
    () => new Map(availableEvents.map((event) => [event.id, event])),
    [availableEvents],
  );

  return (
    <div className="grid gap-2 rounded-lg border border-border-1 bg-surface-2 p-3">
      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_140px_auto] sm:items-center">
        <CompactSelect
          ariaLabel={t("members.eventAccess.eventLabel")}
          value={pickerEventId}
          valueLabel={
            eventOptionsById.get(pickerEventId)?.name ??
            t("members.eventAccess.eventPlaceholder")
          }
          options={pickerEvents}
          className="w-full"
          contentClassName="w-max min-w-(--anchor-width) max-w-[calc(100vw-2rem)]"
          contentAlignItemWithTrigger={false}
          onValueChange={onChangeEvent}
        />
        <CompactSelect
          ariaLabel={t("members.eventAccess.roleLabel")}
          value={selectedRoleId}
          valueLabel={selectedRoleLabel}
          options={eventRoles}
          disabled={eventRoles.length === 0 || busy}
          className="w-full sm:w-[140px]"
          onValueChange={onChangeRole}
        />
        <Button
          type="button"
          size="sm"
          className="w-full gap-1 sm:w-auto"
          disabled={!pickerEventId || !selectedRoleId || busy}
          onClick={onAddGrant}
        >
          <PlusIcon className="size-3.5" aria-hidden="true" />
          {t("members.eventAccess.addRow")}
        </Button>
      </div>
      {eventPagination?.hasMore ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="justify-self-start px-2"
          disabled={busy || eventPagination.loading}
          onClick={eventPagination.onLoadMore}
        >
          {eventPagination.loading
            ? t("common.loading")
            : t("members.eventAccess.loadMoreEvents")}
        </Button>
      ) : null}
    </div>
  );
};
