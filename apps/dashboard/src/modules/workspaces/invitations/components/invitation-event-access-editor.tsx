import { useTranslation } from "@runsheet/i18n";
import { EmptyStateCard } from "@runsheet/ui/components/feedback/empty-state-card";
import { Badge } from "@runsheet/ui/components/ui/badge";
import { Button } from "@runsheet/ui/components/ui/button";
import { cn } from "@runsheet/ui/lib/utils";
import { PlusIcon, Trash2Icon } from "lucide-react";
import { useMemo, useState } from "react";
import {
  CompactSelect,
  DrawerSection,
} from "@/components/drawer/drawer-section";
import {
  type DrawerRoleOption,
  EventAccessAllEventsBox,
} from "@/components/drawer/member-drawer-role-card";
import {
  eventSwatchClassName,
  formatEventDateLabel,
} from "@/modules/events/lib/format-event-display";
import {
  classifyInvitationEventGrant,
  type InvitationEventGrantStaleness,
} from "@/modules/workspaces/invitations/lib/classify-invitation-event-grant";

type EventOption = {
  id: string;
  name: string;
  dates?: ReadonlyArray<{ startsAt: string | Date }> | null;
};

type InvitationEventAccessRow = {
  event: {
    id: string;
    name: string;
    status?: string | null;
    archivedAt?: string | Date | null;
    deletedAt?: string | Date | null;
    dates?: ReadonlyArray<{ startsAt: string | Date }> | null;
  };
  role: {
    id: string;
    name: string;
    isDeleted?: boolean | null;
    deletedAt?: string | Date | null;
  };
};

type GrantHandlers = {
  onAddGrant: (grant: { eventId: string; roleId: string }) => void;
  onRemoveGrant: (grant: { eventId: string; roleId: string }) => void;
  onChangeRole: (args: {
    eventId: string;
    currentRoleId: string;
    nextRoleId: string;
  }) => void;
};

type EditorMode =
  | ({ kind: "drawer" } & GrantHandlers)
  | ({ kind: "dialog" } & GrantHandlers);

export type InvitationEventAccessEditorProps = {
  mode: EditorMode;
  rows: readonly InvitationEventAccessRow[];
  availableEvents: readonly EventOption[];
  eventRoles: readonly DrawerRoleOption[];
  canManageInvitations: boolean;
  canManageEvent: (eventId: string) => boolean;
  busy?: boolean;
  eventPagination?:
    | {
        hasMore: boolean;
        loading: boolean;
        onLoadMore: () => void;
      }
    | undefined;
  /** When true, the section collapses into a non-removable "All events" box. */
  allEventsBranch?: boolean;
  /**
   * Override the per-row staleness classification — used by code that has
   * already classified its grants. Defaults to `classifyInvitationEventGrant`.
   */
  classifyRow?: (
    row: InvitationEventAccessRow,
  ) => InvitationEventGrantStaleness;
};

/**
 * Inline editor for an invitation's pending event grants. Used by both the
 * Invite member dialog (dialog mode: changes mutate local draft state) and
 * the pending invitation drawer (drawer mode: each change submits a full
 * replacement via revoke-and-resend).
 *
 * Layout:
 * - Dialog mode renders the picker form inline at the bottom of the section.
 * - Drawer mode hides the picker behind a header "+ Add" toggle so the
 *   default view stays read-focused.
 * - Each grant row stacks vertically on narrow viewports (event info on
 *   top, role + remove on the second line) and expands to a single row at
 *   `sm` and above.
 */
export const InvitationEventAccessEditor = ({
  mode,
  rows,
  availableEvents,
  eventRoles,
  canManageInvitations,
  canManageEvent,
  busy,
  eventPagination,
  allEventsBranch,
  classifyRow,
}: InvitationEventAccessEditorProps) => {
  const t = useTranslation();
  const [drawerPickerOpen, setDrawerPickerOpen] = useState(false);
  const [pickerEventId, setPickerEventId] = useState("");
  const [pickerRoleId, setPickerRoleId] = useState("");

  const eventOptionsById = useMemo(
    () => new Map(availableEvents.map((event) => [event.id, event])),
    [availableEvents],
  );

  if (allEventsBranch) {
    return (
      <DrawerSection title={t("members.eventAccess.title")}>
        <p className="mb-2 text-xs text-text-3">
          {t("members.eventAccess.invite.allEventsHelper")}
        </p>
        <EventAccessAllEventsBox />
      </DrawerSection>
    );
  }

  const grantedEventIds = new Set(rows.map((row) => row.event.id));
  const pickerEvents = availableEvents.filter(
    (event) => !grantedEventIds.has(event.id),
  );
  const canShowPicker = canManageInvitations && pickerEvents.length > 0;
  const pickerVisible =
    canShowPicker && (mode.kind === "dialog" || drawerPickerOpen);
  const selectedRoleId =
    pickerRoleId && eventRoles.some((role) => role.id === pickerRoleId)
      ? pickerRoleId
      : eventRoles[0]?.id || "";
  const selectedRoleLabel =
    eventRoles.find((role) => role.id === selectedRoleId)?.name ?? "";
  const helperKey =
    mode.kind === "dialog"
      ? "members.eventAccess.invite.helper"
      : "members.eventAccess.specificOnly";

  const handleAddGrant = () => {
    if (!pickerEventId || !selectedRoleId) return;
    mode.onAddGrant({ eventId: pickerEventId, roleId: selectedRoleId });
    setDrawerPickerOpen(false);
    setPickerEventId("");
    setPickerRoleId("");
  };

  const showEmptyState = rows.length === 0 && !pickerVisible;
  const showHeaderToggle = mode.kind === "drawer" && canShowPicker;

  return (
    <DrawerSection
      className="px-5 pt-4"
      title={t("members.eventAccess.title")}
      action={
        showHeaderToggle ? (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-7 gap-1 px-2 text-xs text-foreground"
            disabled={busy}
            onClick={() => setDrawerPickerOpen((value) => !value)}
          >
            <PlusIcon className="size-3.5" aria-hidden="true" />
            {t("members.eventAccess.grant")}
          </Button>
        ) : null
      }
    >
      <p className="mb-2 text-xs text-text-3">{t(helperKey)}</p>
      {rows.length > 0 ? (
        <div className="mb-3 overflow-hidden rounded-lg border border-border-1 bg-surface">
          {rows.map((row) => {
            const classification = (
              classifyRow ?? classifyInvitationEventGrant
            )(row);
            const stale = classification.kind !== "valid";
            const manageable =
              canManageInvitations && canManageEvent(row.event.id);
            return (
              <div
                key={`${row.event.id}:${row.role.id}`}
                className={cn(
                  "grid gap-x-3 gap-y-2 border-border-1 border-b px-3 py-2.5 last:border-b-0",
                  "grid-cols-[22px_minmax(0,1fr)_28px]",
                  "[grid-template-areas:'swatch_name_remove'_'role_role_role']",
                  "sm:grid-cols-[22px_minmax(0,1fr)_150px_28px] sm:items-center",
                  "sm:[grid-template-areas:'swatch_name_role_remove']",
                  stale && "opacity-70",
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 size-[22px] rounded-md [grid-area:swatch] sm:mt-0",
                    eventSwatchClassName(row.event.id),
                  )}
                  aria-hidden="true"
                />
                <div className="min-w-0 [grid-area:name]">
                  <div className="truncate text-xs font-medium">
                    {row.event.name}
                  </div>
                  <div className="truncate text-or text-text-3">
                    {formatEventDateLabel(row.event)}
                  </div>
                  {classification.kind !== "valid" ? (
                    <div className="mt-1">
                      <InvitationEventAccessStaleBadge
                        classification={classification}
                      />
                    </div>
                  ) : null}
                </div>
                <div className="min-w-0 [grid-area:role]">
                  {manageable && !stale ? (
                    <CompactSelect
                      ariaLabel={t("members.eventAccess.roleLabel")}
                      value={row.role.id}
                      valueLabel={row.role.name}
                      options={eventRoles}
                      disabled={busy}
                      className="w-full"
                      onValueChange={(nextRoleId) => {
                        if (nextRoleId === row.role.id) return;
                        mode.onChangeRole({
                          eventId: row.event.id,
                          currentRoleId: row.role.id,
                          nextRoleId,
                        });
                      }}
                    />
                  ) : (
                    <div className="text-xs text-text-3">{row.role.name}</div>
                  )}
                </div>
                <div className="self-start [grid-area:remove] sm:self-center">
                  {manageable ? (
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      className="size-7 text-text-3 hover:text-destructive"
                      disabled={busy}
                      onClick={() =>
                        mode.onRemoveGrant({
                          eventId: row.event.id,
                          roleId: row.role.id,
                        })
                      }
                    >
                      <Trash2Icon aria-hidden="true" />
                      <span className="sr-only">
                        {t("members.eventAccess.revoke")}
                      </span>
                    </Button>
                  ) : (
                    <span aria-hidden="true" />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : null}
      {showEmptyState ? (
        <EmptyStateCard
          variant="muted"
          size="compact"
          title={t("members.eventAccess.none")}
        />
      ) : null}
      {pickerVisible ? (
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
              onValueChange={(nextEventId) => {
                setPickerEventId(nextEventId);
                setPickerRoleId("");
              }}
            />
            <CompactSelect
              ariaLabel={t("members.eventAccess.roleLabel")}
              value={selectedRoleId}
              valueLabel={selectedRoleLabel}
              options={eventRoles}
              disabled={eventRoles.length === 0 || busy}
              className="w-full sm:w-[140px]"
              onValueChange={setPickerRoleId}
            />
            <Button
              type="button"
              size="sm"
              className="w-full gap-1 sm:w-auto"
              disabled={!pickerEventId || !selectedRoleId || busy}
              onClick={handleAddGrant}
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
      ) : null}
    </DrawerSection>
  );
};

const stalenessKey: Record<
  Exclude<InvitationEventGrantStaleness["kind"], "valid">,
  | "members.eventAccess.invitation.willNotApplyEventDeleted"
  | "members.eventAccess.invitation.willNotApplyEventArchived"
  | "members.eventAccess.invitation.willNotApplyRoleDeleted"
> = {
  "stale-event-deleted":
    "members.eventAccess.invitation.willNotApplyEventDeleted",
  "stale-event-archived":
    "members.eventAccess.invitation.willNotApplyEventArchived",
  "stale-role-deleted":
    "members.eventAccess.invitation.willNotApplyRoleDeleted",
};

const InvitationEventAccessStaleBadge = ({
  classification,
}: {
  classification: Exclude<InvitationEventGrantStaleness, { kind: "valid" }>;
}) => {
  const t = useTranslation();
  const tooltipKey = stalenessKey[classification.kind];
  const tooltipId = `invite-grant-stale-${classification.kind}`;
  return (
    <>
      <Badge
        className="h-5 rounded-full border border-status-orange/30 bg-status-orange-soft px-2 text-or font-medium text-status-orange-fg"
        aria-describedby={tooltipId}
      >
        {t("members.eventAccess.invitation.willNotApply")}
      </Badge>
      <span id={tooltipId} className="sr-only">
        {t(tooltipKey)}
      </span>
    </>
  );
};
