import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { CompactSelect } from "@/components/drawer/drawer-section";
import type {
  EventAccessEventOption,
  EventAccessRoleOption,
} from "@/modules/workspaces/members/components/member-event-access-card/types";

export const MemberEventAccessGrantForm = ({
  availableEvents,
  availableRoles,
  busy,
  canGrantSelectedEvent,
  eventId,
  eventsHasNextPage,
  eventsLoadingMore,
  roleId,
  roleLabel,
  onEventIdChange,
  onGrant,
  onLoadMore,
  onRoleIdChange,
}: {
  availableEvents: readonly EventAccessEventOption[];
  availableRoles: readonly EventAccessRoleOption[];
  busy: boolean;
  canGrantSelectedEvent: boolean;
  eventId: string;
  eventsHasNextPage: boolean;
  eventsLoadingMore: boolean;
  roleId: string;
  roleLabel: string;
  onEventIdChange: (value: string) => void;
  onGrant: () => void;
  onLoadMore: () => void;
  onRoleIdChange: (value: string) => void;
}) => {
  const t = useTranslation();
  return (
    <div className="mb-3 grid gap-2 rounded-lg border border-border-1 bg-surface-2 p-3">
      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_150px_auto] sm:items-center">
        <CompactSelect
          ariaLabel={t("members.eventAccess.eventLabel")}
          value={eventId}
          valueLabel={
            availableEvents.find((event) => event.id === eventId)?.name ??
            t("members.eventAccess.eventPlaceholder")
          }
          options={availableEvents}
          className="w-full"
          contentClassName="w-max min-w-(--anchor-width) max-w-[calc(100vw-2rem)]"
          contentAlignItemWithTrigger={false}
          onValueChange={onEventIdChange}
        />
        <CompactSelect
          ariaLabel={t("members.eventAccess.roleLabel")}
          value={roleId}
          valueLabel={roleLabel}
          options={availableRoles}
          disabled={availableRoles.length === 0}
          className="w-full sm:w-[150px]"
          onValueChange={onRoleIdChange}
        />
        <Button
          type="button"
          size="sm"
          className="w-full sm:w-auto"
          disabled={!eventId || !roleId || busy || !canGrantSelectedEvent}
          onClick={onGrant}
        >
          {t("members.eventAccess.grant")}
        </Button>
      </div>
      {eventsHasNextPage ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="justify-self-start px-2"
          disabled={busy || eventsLoadingMore}
          onClick={onLoadMore}
        >
          {eventsLoadingMore
            ? t("common.loading")
            : t("members.eventAccess.loadMoreEvents")}
        </Button>
      ) : null}
    </div>
  );
};
