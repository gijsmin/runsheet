import { useTranslation } from "@runsheet/i18n";
import { AddEventMemberDialog } from "@/modules/events/components/add-event-member-dialog";
import { ChangeEventRoleDialog } from "@/modules/events/components/change-event-role-dialog";
import { EventMembersCard } from "@/modules/events/components/event-members-view/members-card";
import { EventMembersPageShell } from "@/modules/events/components/event-members-view/page-shell";
import { EventMembersRetryGrantAlert } from "@/modules/events/components/event-members-view/retry-grant-alert";
import type { EventMembersViewProps } from "@/modules/events/components/event-members-view/types";
import { RevokeEventAccessDialog } from "@/modules/events/components/revoke-event-access-dialog";

/** Pure presentational layer for Settings → Members. */
export const EventMembersView = ({
  eventName,
  memberships,
  fetching,
  loadError,
  canMutate,
  readOnlyReason,
  busy,
  candidateMembers,
  loadingOptions,
  optionsError,
  rolesForMember,
  rolesForChangingMember,
  addOpen,
  changing,
  removing,
  retryGrant,
  retryGrantErrorKey,
  addDisabled,
  onOpenAdd,
  onCloseAdd,
  onGrant,
  onCloseChange,
  onSelectForChange,
  onChangeRole,
  onCloseRevoke,
  onSelectForRevoke,
  onRevoke,
  onRetryGrant,
  onRetryGrantFailed,
  onRetryLoad,
}: EventMembersViewProps) => {
  const t = useTranslation();
  return (
    <EventMembersPageShell
      canMutate={canMutate}
      addDisabled={addDisabled}
      onAdd={onOpenAdd}
    >
      <EventMembersRetryGrantAlert
        busy={busy}
        retryGrant={retryGrant}
        retryGrantErrorKey={retryGrantErrorKey}
        onRetryGrant={onRetryGrant}
        onRetryGrantFailed={onRetryGrantFailed}
      />

      <EventMembersCard
        memberships={memberships}
        fetching={fetching}
        error={loadError}
        canMutate={canMutate}
        readOnlyReason={readOnlyReason}
        busy={busy}
        onAdd={onOpenAdd}
        onRetry={onRetryLoad}
        onChangeRole={onSelectForChange}
        onRevoke={onSelectForRevoke}
      />

      <p className="max-w-3xl text-sm leading-6 text-text-3">
        {t("events.settings.memberships.implicitAccessNote")}
      </p>

      <AddEventMemberDialog
        open={addOpen}
        members={candidateMembers}
        rolesForMember={rolesForMember}
        busy={busy}
        loadingOptions={loadingOptions}
        optionsError={optionsError}
        onOpenChange={(open) => (open ? onOpenAdd() : onCloseAdd())}
        onSubmit={onGrant}
      />
      <ChangeEventRoleDialog
        open={changing !== null}
        eventName={eventName}
        membership={changing}
        roles={rolesForChangingMember}
        busy={busy}
        onOpenChange={(open) => {
          if (!open) onCloseChange();
        }}
        onSubmit={onChangeRole}
        onRetryGrant={onRetryGrant}
      />
      <RevokeEventAccessDialog
        open={removing !== null}
        membership={removing}
        busy={busy}
        onOpenChange={(open) => {
          if (!open) onCloseRevoke();
        }}
        onSubmit={onRevoke}
      />
    </EventMembersPageShell>
  );
};
