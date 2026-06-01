import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@runsheet/ui/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@runsheet/ui/components/ui/select";
import { useState } from "react";
import { toast } from "sonner";
import { useEventsIndexQuery } from "@/modules/events/api/use-events-index-query";
import { DEFAULT_EVENT_LIST_SEARCH } from "@/modules/events/lib/event-list-search";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";
import { useWorkspaceMembers } from "@/modules/workspaces/members/api/use-workspace-members";
import { useAssignEventRole } from "@/modules/workspaces/roles/api/use-assign-event-role";
import { useAssignWorkspaceRole } from "@/modules/workspaces/roles/api/use-assign-workspace-role";
import type { useRoleDetail } from "@/modules/workspaces/roles/api/use-role-detail";

type Role = NonNullable<ReturnType<typeof useRoleDetail>["role"]>;

/** Dialog that grants the current role to a workspace member (and an event for event-scope roles). */
export const RoleAssignUserDialog = ({
  open,
  onOpenChange,
  workspace,
  role,
  onAssigned,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspace: ActiveWorkspace;
  role: Role;
  onAssigned: () => Promise<void>;
}) => {
  const t = useTranslation();
  const members = useWorkspaceMembers(workspace.id);
  const events = useEventsIndexQuery({
    workspaceSlug: workspace.slug,
    search: DEFAULT_EVENT_LIST_SEARCH,
    enabled: role.scope === "EVENT",
  });
  const assignWorkspace = useAssignWorkspaceRole();
  const assignEvent = useAssignEventRole();
  const [memberId, setMemberId] = useState("");
  const [eventId, setEventId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const eligibleMembers = members.members.filter(
    (member) => role.scope === "EVENT" || member.role.id !== role.id,
  );

  const submit = async () => {
    if (!memberId || submitting) return;
    setSubmitting(true);
    try {
      if (role.scope === "WORKSPACE") {
        await assignWorkspace.updateWorkspaceMemberRole(memberId, role.id);
        toast.success(t("roles.assignedUsers.assignedWorkspaceRole"));
      } else if (eventId) {
        await assignEvent.grantEventMembership({
          workspaceMembershipId: memberId,
          roleId: role.id,
          eventId,
        });
        toast.success(t("roles.assignedUsers.assignedEventRole"));
      }
      await onAssigned();
      onOpenChange(false);
      setMemberId("");
      setEventId("");
    } catch {
      toast.error(t("roles.errors.unknown"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {t("roles.assignedUsers.assignDialog.title")}
          </DialogTitle>
          <DialogDescription>
            {t("roles.assignedUsers.assignDialog.description")}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <div className="grid gap-1.5 text-sm">
            <label className="font-medium" htmlFor="role-assign-member">
              {t("roles.assignedUsers.assignDialog.memberLabel")}
            </label>
            <Select
              value={memberId}
              onValueChange={(value) => value && setMemberId(value)}
            >
              <SelectTrigger id="role-assign-member" className="w-full">
                {eligibleMembers.find((member) => member.id === memberId)?.user
                  .email ??
                  t("roles.assignedUsers.assignDialog.memberPlaceholder")}
              </SelectTrigger>
              <SelectContent>
                {eligibleMembers.map((member) => (
                  <SelectItem key={member.id} value={member.id}>
                    {member.user.email}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {role.scope === "EVENT" ? (
            <div className="grid gap-1.5 text-sm">
              <label className="font-medium" htmlFor="role-assign-event">
                {t("roles.assignedUsers.assignDialog.eventLabel")}
              </label>
              <Select
                value={eventId}
                onValueChange={(value) => value && setEventId(value)}
              >
                <SelectTrigger id="role-assign-event">
                  {events.rows.find((event) => event.id === eventId)?.name ??
                    t("roles.assignedUsers.assignDialog.eventPlaceholder")}
                </SelectTrigger>
                <SelectContent>
                  {events.rows.map((event) => (
                    <SelectItem key={event.id} value={event.id}>
                      {event.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}
          {role.scope === "EVENT" && events.hasNextPage ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="justify-self-start px-2"
              disabled={events.isLoadingMore || submitting}
              onClick={() => void events.loadMore()}
            >
              {events.isLoadingMore
                ? t("common.loading")
                : t("members.eventAccess.loadMoreEvents")}
            </Button>
          ) : null}
        </div>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>
            {t("common.cancel")}
          </DialogClose>
          <Button
            type="button"
            disabled={
              !memberId ||
              (role.scope === "EVENT" && !eventId) ||
              submitting ||
              assignWorkspace.fetching ||
              assignEvent.fetching
            }
            onClick={() => void submit()}
          >
            {submitting || assignWorkspace.fetching || assignEvent.fetching
              ? t("roles.assignedUsers.assignDialog.submitting")
              : t("roles.assignedUsers.assignDialog.submit")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
