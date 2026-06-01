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
import { Input } from "@runsheet/ui/components/ui/input";
import { Kbd } from "@runsheet/ui/components/ui/kbd";
import { Label } from "@runsheet/ui/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@runsheet/ui/components/ui/select";
import { inviteWorkspaceMemberInputSchema } from "@runsheet/validation";
import { UserPlusIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { isAppError } from "@/lib/app-error";
import {
  canInviteWorkspaceMembers,
  canManageEventMembers,
} from "@/lib/permissions";
import { useEventsIndexQuery } from "@/modules/events/api/use-events-index-query";
import { DEFAULT_EVENT_LIST_SEARCH } from "@/modules/events/lib/event-list-search";
import { useEventRoleOptions } from "@/modules/workspaces/access/api/use-event-role-options";
import { roleCollapsesToAllEvents } from "@/modules/workspaces/access/lib/all-events-collapse";
import { getAssignableWorkspaceRoles } from "@/modules/workspaces/access/lib/role-visibility";
import { PlanLimitUpgradePrompt } from "@/modules/workspaces/billing/components/plan-limit-upgrade-prompt";
import {
  type PlanLimitErrorInfo,
  parsePlanLimitError,
} from "@/modules/workspaces/billing/lib/plan-limit-error";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";
import { useInviteWorkspaceMember } from "@/modules/workspaces/invitations/api/use-invite-workspace-member";
import { InvitationEventAccessEditor } from "@/modules/workspaces/invitations/components/invitation-event-access-editor";
import { classifyInviteError } from "@/modules/workspaces/invitations/lib/invite-error-map";
import {
  addGrantToDraft,
  type InviteEventGrantDraftRow,
  removeGrantFromDraftAt,
  setGrantRoleAt,
} from "@/modules/workspaces/invitations/lib/invite-event-grant-draft";
import { buildInviteEventGrantPayload } from "@/modules/workspaces/invitations/lib/invite-event-grant-payload";

type RoleOption = {
  id: string;
  name: string;
  key?: string | null;
  permissions?: ReadonlyArray<{ key: string }> | null;
};

type RowError = { eventId: string; roleId: string; key: string };
type Translate = ReturnType<typeof useTranslation>;

export const InviteMemberDialog = ({
  workspace,
  roles,
  disabled,
  onSuccess,
}: {
  workspace: ActiveWorkspace;
  roles: readonly RoleOption[];
  disabled?: boolean;
  onSuccess: () => void;
}) => {
  const t = useTranslation();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [roleId, setRoleId] = useState("");
  const [draft, setDraft] = useState<InviteEventGrantDraftRow[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [rowError, setRowError] = useState<RowError | null>(null);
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
            void handleSubmit({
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
          <div className="grid gap-2">
            <Label htmlFor="invite-email">
              {t("members.invite.emailLabel")}
            </Label>
            <Input
              id="invite-email"
              type="email"
              value={email}
              placeholder={t("members.invite.emailPlaceholder")}
              onChange={(event) => {
                setEmail(event.currentTarget.value);
                setFormError(null);
                setPlanLimitError(null);
              }}
              aria-invalid={Boolean(formError)}
              aria-describedby={formErrorId}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="invite-role">{t("members.invite.roleLabel")}</Label>
            <Select
              value={selectedRoleId}
              onValueChange={(nextValue) => {
                if (nextValue !== null) {
                  setRoleId(nextValue);
                  setFormError(null);
                  setPlanLimitError(null);
                }
              }}
            >
              <SelectTrigger
                id="invite-role"
                className="h-10 w-full justify-between rounded-md border-input bg-background px-3 text-sm shadow-none"
                aria-describedby={formErrorId}
              >
                <span>
                  {visibleRoles.find((role) => role.id === selectedRoleId)
                    ?.name ?? ""}
                </span>
              </SelectTrigger>
              <SelectContent align="start">
                {visibleRoles.map((role) => (
                  <SelectItem key={role.id} value={role.id}>
                    {role.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {showEventAccessSection ? (
            <div className="-mx-5 -mt-4" aria-describedby={rowErrorId}>
              <InvitationEventAccessEditor
                mode={{
                  kind: "dialog",
                  onAddGrant: (grant) => {
                    setRowError(null);
                    setDraft((current) => addGrantToDraft(current, grant));
                  },
                  onRemoveGrant: ({ eventId, roleId: existingRoleId }) => {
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
                  },
                  onChangeRole: ({ eventId, currentRoleId, nextRoleId }) => {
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
                  },
                }}
                rows={rows}
                availableEvents={eventOptions}
                eventRoles={eventRoleOptions.roles}
                canManageInvitations={canInviteWorkspaceMembers(
                  workspace.permissions,
                )}
                canManageEvent={canManageEvent}
                busy={fetching}
                eventPagination={{
                  hasMore: events.hasNextPage,
                  loading: events.isLoadingMore,
                  onLoadMore: () => void events.loadMore(),
                }}
                allEventsBranch={allEvents}
              />
            </div>
          ) : null}
          {rowError ? (
            <p
              id={rowErrorId}
              role="alert"
              className="text-sm text-destructive"
            >
              {rowError.key}
            </p>
          ) : null}
          {planLimitError ? (
            <PlanLimitUpgradePrompt
              workspaceSlug={workspace.slug}
              info={planLimitError}
              className="mb-0"
            />
          ) : null}
          {formError ? (
            <p
              id={formErrorId}
              role="alert"
              className="text-sm text-destructive"
            >
              {formError}
            </p>
          ) : null}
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

const handleSubmit = async (args: {
  email: string;
  roleId: string;
  draft: readonly InviteEventGrantDraftRow[];
  allEvents: boolean;
  inviteWorkspaceMember: (input: {
    email: string;
    roleId: string;
    eventGrants?: { eventId: string; roleId: string }[] | null;
  }) => Promise<unknown>;
  onError: (
    error: { level: "row"; row: RowError } | { level: "form"; message: string },
  ) => void;
  onPlanLimitError: (error: PlanLimitErrorInfo) => void;
  onSuccess: () => void;
  translateKey: Translate;
}) => {
  const payload = buildInviteEventGrantPayload({
    draft: args.draft,
    allEvents: args.allEvents,
  });
  const parsed = inviteWorkspaceMemberInputSchema.safeParse({
    email: args.email,
    roleId: args.roleId,
    ...(payload === undefined ? {} : { eventGrants: [...payload] }),
  });
  if (!parsed.success) {
    args.onError({
      level: "form",
      message: args.translateKey("members.invite.errors.invalid"),
    });
    return;
  }

  try {
    await args.inviteWorkspaceMember({
      email: parsed.data.email,
      roleId: parsed.data.roleId,
      eventGrants: parsed.data.eventGrants ?? null,
    });
    args.onSuccess();
  } catch (error) {
    const appError = isAppError(error) ? error : null;
    const planLimitError = parsePlanLimitError(appError);
    if (planLimitError) {
      args.onPlanLimitError(planLimitError);
      return;
    }
    const classification = classifyInviteError(appError);
    if (classification.level === "row") {
      const last = args.draft[args.draft.length - 1];
      args.onError({
        level: "row",
        row: {
          eventId: last?.eventId ?? "",
          roleId: last?.roleId ?? "",
          key: args.translateKey(classification.key),
        },
      });
    } else {
      args.onError({
        level: "form",
        message: args.translateKey(classification.key),
      });
    }
  }
};
