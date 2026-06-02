import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@runsheet/ui/components/ui/dialog";
import { Kbd } from "@runsheet/ui/components/ui/kbd";
import { UserPlusIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  canInviteWorkspaceMembers,
  canManageEventMembers,
} from "@/lib/permissions";
import { useEventsIndexQuery } from "@/modules/events/api/use-events-index-query";
import { DEFAULT_EVENT_LIST_SEARCH } from "@/modules/events/lib/event-list-search";
import { useEventRoleOptions } from "@/modules/workspaces/access/api/use-event-role-options";
import { roleCollapsesToAllEvents } from "@/modules/workspaces/access/lib/all-events-collapse";
import { getAssignableWorkspaceRoles } from "@/modules/workspaces/access/lib/role-visibility";
import type { PlanLimitErrorInfo } from "@/modules/workspaces/billing/lib/plan-limit-error";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";
import { useInviteWorkspaceMember } from "@/modules/workspaces/invitations/api/use-invite-workspace-member";
import { InviteMemberEventAccessSection } from "@/modules/workspaces/invitations/components/invite-member-dialog/event-access-section";
import { InviteMemberFeedback } from "@/modules/workspaces/invitations/components/invite-member-dialog/feedback";
import {
  InviteMemberFormFields,
  type InviteMemberRoleOption,
} from "@/modules/workspaces/invitations/components/invite-member-dialog/form-fields";
import {
  addGrantToDraft,
  type InviteEventGrantDraftRow,
  removeGrantFromDraftAt,
  setGrantRoleAt,
} from "@/modules/workspaces/invitations/lib/invite-event-grant-draft";
import {
  type InviteMemberRowError,
  submitInviteMember,
} from "@/modules/workspaces/invitations/lib/submit-invite-member";

export const InviteMemberDialog = ({
  workspace,
  roles,
  disabled,
  onSuccess,
}: {
  workspace: ActiveWorkspace;
  roles: readonly InviteMemberRoleOption[];
  disabled?: boolean;
  onSuccess: () => void;
}) => {
  const t = useTranslation();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [roleId, setRoleId] = useState("");
  const [draft, setDraft] = useState<InviteEventGrantDraftRow[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [rowError, setRowError] = useState<InviteMemberRowError | null>(null);
  const [planLimitError, setPlanLimitError] =
    useState<PlanLimitErrorInfo | null>(null);
  const { inviteWorkspaceMember, fetching } = useInviteWorkspaceMember(
    workspace.id,
  );
  const eventRoleOptions = useEventRoleOptions(workspace.id);
  const events = useEventsIndexQuery({
    workspaceSlug: workspace.slug,
    search: DEFAULT_EVENT_LIST_SEARCH,
    pageSize: 100,
    enabled: open && canInviteWorkspaceMembers(workspace.permissions),
  });

  const visibleRoles = useMemo(
    () => getAssignableWorkspaceRoles(roles, workspace.role?.key),
    [roles, workspace.role?.key],
  );
  const selectedRoleId = roleId || visibleRoles[0]?.id || "";
  const selectedRole = visibleRoles.find((role) => role.id === selectedRoleId);
  const allEvents = selectedRole
    ? roleCollapsesToAllEvents(selectedRole)
    : false;

  const workspaceWideEventManager = canManageEventMembers(
    workspace.permissions,
  );
  const eventsById = useMemo(
    () => new Map(events.rows.map((event) => [event.id, event])),
    [events.rows],
  );
  const canManageEvent = (eventId: string): boolean =>
    workspaceWideEventManager ||
    canManageEventMembers(eventsById.get(eventId)?.permissions ?? []);

  const manageableEvents = events.rows.filter(
    (event) => event.status !== "ARCHIVED" && canManageEvent(event.id),
  );

  const showEventAccessSection =
    canInviteWorkspaceMembers(workspace.permissions) &&
    (workspaceWideEventManager || manageableEvents.length > 0);
  const formErrorId = formError ? "invite-member-form-error" : undefined;
  const rowErrorId = rowError ? "invite-member-grants-error" : undefined;
  const errorDescriptionIds =
    [formErrorId, rowErrorId].filter(Boolean).join(" ") || undefined;

  const eventOptions = manageableEvents.map((event) => ({
    id: event.id,
    name: event.name,
    dates: event.dates,
  }));

  const rows = draft.map((entry) => {
    const event = eventsById.get(entry.eventId);
    const role = eventRoleOptions.roles.find(
      (option) => option.id === entry.roleId,
    );
    return {
      event: {
        id: entry.eventId,
        name: event?.name ?? entry.eventId,
        status: event?.status ?? null,
        dates: event?.dates ?? null,
      },
      role: {
        id: entry.roleId,
        name: role?.name ?? entry.roleId,
        isDeleted: role?.isDeleted ?? false,
      },
    };
  });

  const resetForm = () => {
    setEmail("");
    setRoleId("");
    setDraft([]);
    setFormError(null);
    setRowError(null);
    setPlanLimitError(null);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) resetForm();
      }}
    >
      <DialogTrigger render={<Button disabled={disabled} size="sm" />}>
        <UserPlusIcon />
        {t("members.invite.button")}
        <Kbd className="ml-1 hidden border-white/20 bg-white/15 text-white md:inline-flex">
          {t("members.invite.shortcut")}
        </Kbd>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>{t("members.invite.title")}</DialogTitle>
          <DialogDescription>
            {t("members.invite.description")}
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4"
          aria-describedby={errorDescriptionIds}
          onSubmit={(event) => {
            event.preventDefault();
            void submitInviteMember({
              email,
              roleId: selectedRoleId,
              draft,
              allEvents,
              inviteWorkspaceMember,
              onError: (error) => {
                setPlanLimitError(null);
                if (error.level === "row") setRowError(error.row);
                else {
                  setFormError(error.message);
                  setRowError(null);
                }
              },
              onPlanLimitError: (error) => {
                setFormError(null);
                setRowError(null);
                setPlanLimitError(error);
              },
              onSuccess: () => {
                toast.success(t("members.invite.success"));
                setOpen(false);
                resetForm();
                onSuccess();
              },
              translateKey: t,
            });
          }}
        >
          <InviteMemberFormFields
            email={email}
            selectedRoleId={selectedRoleId}
            visibleRoles={visibleRoles}
            formErrorId={formErrorId}
            hasFormError={Boolean(formError)}
            onEmailChange={(value) => {
              setEmail(value);
              setFormError(null);
              setPlanLimitError(null);
            }}
            onRoleChange={(nextValue) => {
              setRoleId(nextValue);
              setFormError(null);
              setPlanLimitError(null);
            }}
          />
          {showEventAccessSection ? (
            <InviteMemberEventAccessSection
              rowErrorId={rowErrorId}
              rows={rows}
              eventOptions={eventOptions}
              eventRoles={eventRoleOptions.roles}
              canManageInvitations={canInviteWorkspaceMembers(
                workspace.permissions,
              )}
              canManageEvent={canManageEvent}
              busy={fetching}
              hasMoreEvents={events.hasNextPage}
              loadingMoreEvents={events.isLoadingMore}
              onLoadMoreEvents={() => void events.loadMore()}
              allEventsBranch={allEvents}
              onAddGrant={(grant) => {
                setFormError(null);
                setRowError(null);
                setDraft((current) => addGrantToDraft(current, grant));
              }}
              onRemoveGrant={({ eventId, roleId: existingRoleId }) => {
                setRowError(null);
                setDraft((current) => {
                  const index = current.findIndex(
                    (entry) =>
                      entry.eventId === eventId &&
                      entry.roleId === existingRoleId,
                  );
                  return index >= 0
                    ? removeGrantFromDraftAt(current, index)
                    : [...current];
                });
              }}
              onChangeRole={({ eventId, currentRoleId, nextRoleId }) => {
                setRowError(null);
                setDraft((current) => {
                  const index = current.findIndex(
                    (entry) =>
                      entry.eventId === eventId &&
                      entry.roleId === currentRoleId,
                  );
                  return index >= 0
                    ? setGrantRoleAt(current, index, nextRoleId)
                    : [...current];
                });
              }}
            />
          ) : null}
          <InviteMemberFeedback
            workspaceSlug={workspace.slug}
            rowErrorId={rowErrorId}
            formErrorId={formErrorId}
            rowError={rowError}
            formError={formError}
            planLimitError={planLimitError}
          />
          <DialogFooter>
            <Button type="submit" disabled={fetching || !selectedRoleId}>
              {fetching
                ? t("members.invite.submitting")
                : t("members.invite.submit")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
