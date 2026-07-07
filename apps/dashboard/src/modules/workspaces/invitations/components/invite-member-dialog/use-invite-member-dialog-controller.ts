import { useTranslation } from "@runsheet/i18n";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { composeDescribedBy } from "@/lib/aria";
import { useEventsIndexQuery } from "@/modules/events/api/use-events-index-query";
import { DEFAULT_EVENT_LIST_SEARCH } from "@/modules/events/lib/event-list-search";
import { useEventRoleOptions } from "@/modules/workspaces/access/api/use-event-role-options";
import { roleCollapsesToAllEvents } from "@/modules/workspaces/access/lib/all-events-collapse";
import { getAssignableWorkspaceRoles } from "@/modules/workspaces/access/lib/role-visibility";
import type { PlanLimitErrorInfo } from "@/modules/workspaces/billing/lib/plan-limit-error";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";
import { useInviteWorkspaceMember } from "@/modules/workspaces/invitations/api/use-invite-workspace-member";
import type { InviteMemberRoleOption } from "@/modules/workspaces/invitations/components/invite-member-dialog/form-fields";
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

export const useInviteMemberDialogController = ({
  workspace,
  roles,
  onSuccess,
}: {
  workspace: ActiveWorkspace;
  roles: readonly InviteMemberRoleOption[];
  onSuccess: () => void;
}) => {
  const t = useTranslation();
  const [open, setOpenState] = useState(false);
  const [email, setEmailState] = useState("");
  const [roleId, setRoleIdState] = useState("");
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
    enabled: open && workspace.permissions.includes("workspace.members.invite"),
  });

  const visibleRoles = useMemo(
    () => getAssignableWorkspaceRoles(roles, workspace.role?.key),
    [roles, workspace.role?.key],
  );
  // Default to the least-privilege assignable role instead of the first (which
  // is Owner for an Owner caller) so a hurried Send can't grant full ownership.
  const defaultRoleId = (
    visibleRoles.find((role) => role.key === "viewer") ?? visibleRoles[0]
  )?.id;
  const selectedRoleId = roleId || defaultRoleId || "";
  const selectedRole = visibleRoles.find((role) => role.id === selectedRoleId);
  const allEvents = selectedRole
    ? roleCollapsesToAllEvents(selectedRole)
    : false;

  const workspaceWideEventManager = workspace.permissions.includes(
    "event.members.manage",
  );
  const eventsById = useMemo(
    () => new Map(events.rows.map((event) => [event.id, event])),
    [events.rows],
  );
  const canManageEvent = (eventId: string): boolean =>
    workspaceWideEventManager ||
    (eventsById.get(eventId)?.permissions ?? []).includes(
      "event.members.manage",
    );

  const manageableEvents = events.rows.filter(
    (event) => event.status !== "ARCHIVED" && canManageEvent(event.id),
  );
  const showEventAccessSection =
    workspace.permissions.includes("workspace.members.invite") &&
    (workspaceWideEventManager || manageableEvents.length > 0);

  const formErrorId = formError ? "invite-member-form-error" : undefined;
  const rowErrorId = rowError ? "invite-member-grants-error" : undefined;
  const errorDescriptionIds = composeDescribedBy([formErrorId, rowErrorId]);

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
    setEmailState("");
    setRoleIdState("");
    setDraft([]);
    setFormError(null);
    setRowError(null);
    setPlanLimitError(null);
  };

  const setOpen = (next: boolean) => {
    setOpenState(next);
    if (!next) resetForm();
  };

  const clearTopLevelErrors = () => {
    setFormError(null);
    setPlanLimitError(null);
  };

  return {
    allEvents,
    canManageEvent,
    canManageInvitations: workspace.permissions.includes(
      "workspace.members.invite",
    ),
    email,
    errorDescriptionIds,
    eventOptions,
    eventRoles: eventRoleOptions.roles,
    fetching,
    formError,
    formErrorId,
    hasMoreEvents: events.hasNextPage,
    loadingMoreEvents: events.isLoadingMore,
    open,
    planLimitError,
    rowError,
    rowErrorId,
    rows,
    selectedRoleId,
    showEventAccessSection,
    visibleRoles,
    onAddGrant: (grant: InviteEventGrantDraftRow) => {
      setFormError(null);
      setRowError(null);
      setDraft((current) => addGrantToDraft(current, grant));
    },
    onChangeRole: ({
      eventId,
      currentRoleId,
      nextRoleId,
    }: {
      eventId: string;
      currentRoleId: string;
      nextRoleId: string;
    }) => {
      setRowError(null);
      setDraft((current) => {
        const index = current.findIndex(
          (entry) =>
            entry.eventId === eventId && entry.roleId === currentRoleId,
        );
        return index >= 0
          ? setGrantRoleAt(current, index, nextRoleId)
          : [...current];
      });
    },
    onEmailChange: (value: string) => {
      setEmailState(value);
      clearTopLevelErrors();
    },
    onLoadMoreEvents: () => void events.loadMore(),
    onOpenChange: setOpen,
    onRemoveGrant: ({
      eventId,
      roleId: existingRoleId,
    }: {
      eventId: string;
      roleId: string;
    }) => {
      setRowError(null);
      setDraft((current) => {
        const index = current.findIndex(
          (entry) =>
            entry.eventId === eventId && entry.roleId === existingRoleId,
        );
        return index >= 0
          ? removeGrantFromDraftAt(current, index)
          : [...current];
      });
    },
    onRoleChange: (nextValue: string) => {
      setRoleIdState(nextValue);
      clearTopLevelErrors();
    },
    onSubmit: () =>
      submitInviteMember({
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
          setOpenState(false);
          resetForm();
          onSuccess();
        },
        translateKey: t,
      }),
  };
};
