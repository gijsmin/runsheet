import { useTranslation } from "@runsheet/i18n";
import { EmptyStateCard } from "@runsheet/ui/components/feedback/empty-state-card";
import { Button } from "@runsheet/ui/components/ui/button";
import { PlusIcon } from "lucide-react";
import { useState } from "react";
import { DrawerSection } from "@/components/drawer/drawer-section";
import { EventAccessAllEventsBox } from "@/components/drawer/member-drawer-role-card";
import { InvitationEventGrantList } from "@/modules/workspaces/invitations/components/invitation-event-access-editor/grant-list";
import { InvitationEventGrantPicker } from "@/modules/workspaces/invitations/components/invitation-event-access-editor/grant-picker";
import type {
  DrawerRoleOption,
  EditorMode,
  EventAccessPagination,
  EventOption,
  InvitationEventAccessClassifier,
  InvitationEventAccessRow,
} from "@/modules/workspaces/invitations/components/invitation-event-access-editor/types";
import { getInvitationEventAccessPickerState } from "@/modules/workspaces/invitations/lib/invitation-event-access-editor-state";

export type InvitationEventAccessEditorProps = {
  mode: EditorMode;
  rows: readonly InvitationEventAccessRow[];
  availableEvents: readonly EventOption[];
  eventRoles: readonly DrawerRoleOption[];
  canManageInvitations: boolean;
  canManageEvent: (eventId: string) => boolean;
  busy?: boolean;
  eventPagination?: EventAccessPagination;
  /** When true, the section collapses into a non-removable "All events" box. */
  allEventsBranch?: boolean;
  /**
   * Override the per-row staleness classification — used by code that has
   * already classified its grants. Defaults to `classifyInvitationEventGrant`.
   */
  classifyRow?: InvitationEventAccessClassifier;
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

  const {
    pickerEvents,
    pickerVisible,
    selectedRoleId,
    selectedRoleLabel,
    showEmptyState,
    showHeaderToggle,
  } = getInvitationEventAccessPickerState({
    modeKind: mode.kind,
    rows,
    availableEvents,
    eventRoles,
    canManageInvitations,
    drawerPickerOpen,
    pickerRoleId,
  });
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
      <InvitationEventGrantList
        rows={rows}
        eventRoles={eventRoles}
        canManageInvitations={canManageInvitations}
        canManageEvent={canManageEvent}
        busy={busy}
        classifyRow={classifyRow}
        onRemoveGrant={mode.onRemoveGrant}
        onChangeRole={mode.onChangeRole}
      />
      {showEmptyState ? (
        <EmptyStateCard
          variant="muted"
          size="compact"
          title={t("members.eventAccess.none")}
        />
      ) : null}
      {pickerVisible ? (
        <InvitationEventGrantPicker
          availableEvents={availableEvents}
          pickerEvents={pickerEvents}
          eventRoles={eventRoles}
          pickerEventId={pickerEventId}
          selectedRoleId={selectedRoleId}
          selectedRoleLabel={selectedRoleLabel}
          busy={busy}
          eventPagination={eventPagination}
          onChangeEvent={(nextEventId) => {
            setPickerEventId(nextEventId);
            setPickerRoleId("");
          }}
          onChangeRole={setPickerRoleId}
          onAddGrant={handleAddGrant}
        />
      ) : null}
    </DrawerSection>
  );
};
