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
import { useNavigate } from "@tanstack/react-router";
import { Trash2Icon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { isAppError } from "@/lib/app-error";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";
import { useDeleteRole } from "@/modules/workspaces/roles/api/use-delete-role";
import { useRoleAssignedEventMemberships } from "@/modules/workspaces/roles/api/use-role-assigned-event-memberships";
import { useRoleAssignedInvitations } from "@/modules/workspaces/roles/api/use-role-assigned-invitations";
import { useRoleAssignedMembers } from "@/modules/workspaces/roles/api/use-role-assigned-members";
import type { useRoleDetail } from "@/modules/workspaces/roles/api/use-role-detail";
import { selectDeleteRoleBranch } from "@/modules/workspaces/roles/lib/delete-role-branch";
import { mapDeleteRoleError } from "@/modules/workspaces/roles/lib/role-error-map";

type Role = NonNullable<ReturnType<typeof useRoleDetail>["role"]>;

/** Header trash button + confirm/rejection dialog for soft-deleting a custom role. */
export const RoleDeleteAction = ({
  role,
  workspace,
}: {
  role: Role;
  workspace: ActiveWorkspace;
}) => {
  const t = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        className="text-muted-foreground hover:text-destructive"
        aria-label={t("roles.drawer.delete")}
        onClick={() => setOpen(true)}
      >
        <Trash2Icon aria-hidden="true" />
      </Button>
      <DeleteRoleDialog
        open={open}
        onOpenChange={setOpen}
        role={role}
        workspace={workspace}
      />
    </>
  );
};

const DeleteRoleDialog = ({
  open,
  onOpenChange,
  role,
  workspace,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  role: Role;
  workspace: ActiveWorkspace;
}) => {
  const t = useTranslation();
  const navigate = useNavigate();
  const mutation = useDeleteRole();
  const assignedMembers = useRoleAssignedMembers(
    workspace.id,
    open && role.scope === "WORKSPACE" ? role.id : null,
    1,
  );
  const assignedInvitations = useRoleAssignedInvitations(
    workspace.id,
    open && role.scope === "WORKSPACE" ? role.id : null,
    1,
  );
  const assignedEventMemberships = useRoleAssignedEventMemberships(
    workspace.id,
    open && role.scope === "EVENT" ? role.id : null,
    1,
  );
  const loadedWorkspaceCount =
    assignedMembers.totalCount + assignedInvitations.totalCount;
  const assignedMemberCount =
    role.scope === "WORKSPACE"
      ? loadedWorkspaceCount > 0
        ? assignedMembers.totalCount
        : role.assignedMemberCount
      : 0;
  const openInvitationCount =
    role.scope === "WORKSPACE" ? assignedInvitations.totalCount : 0;
  const eventMembershipCount =
    role.scope === "EVENT"
      ? assignedEventMemberships.totalCount > 0
        ? assignedEventMemberships.totalCount
        : role.assignedMemberCount
      : 0;
  const branch = selectDeleteRoleBranch({
    assignedMemberCount,
    openInvitationCount,
    eventMembershipCount,
  });
  const isBlocked = branch.kind === "rejection";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isBlocked
              ? t("roles.delete.rejectionTitle")
              : t("roles.delete.title")}
          </DialogTitle>
          <DialogDescription>
            {isBlocked
              ? t("roles.delete.rejectionDescription")
              : t("roles.delete.description")}
          </DialogDescription>
        </DialogHeader>
        {isBlocked ? (
          <div className="grid gap-1 rounded-lg border border-border-1 bg-surface p-3 text-sm text-text-2">
            {assignedMemberCount > 0 ? (
              <div>
                {t("roles.delete.assignedMembers", {
                  count: assignedMemberCount,
                })}
              </div>
            ) : null}
            {openInvitationCount > 0 ? (
              <div>
                {t("roles.delete.pendingInvitations", {
                  count: openInvitationCount,
                })}
              </div>
            ) : null}
            {eventMembershipCount > 0 ? (
              <div>
                {t("roles.delete.eventMemberships", {
                  count: eventMembershipCount,
                })}
              </div>
            ) : null}
          </div>
        ) : null}
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>
            {t("common.cancel")}
          </DialogClose>
          {isBlocked ? (
            <Button
              type="button"
              onClick={() => {
                onOpenChange(false);
                void navigate({
                  to: "/$workspaceSlug/settings/roles/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}",
                  params: {
                    workspaceSlug: workspace.slug,
                    drawerSegment: role.id,
                    drawerDetailSegment: "assigned-users",
                    drawerTabSegment: undefined,
                  },
                });
              }}
            >
              {t("roles.delete.openAssignedUsers")}
            </Button>
          ) : (
            <Button
              type="button"
              variant="destructive"
              disabled={mutation.fetching}
              onClick={async () => {
                try {
                  await mutation.deleteRole(role.id);
                  toast.success(t("roles.delete.success"));
                  onOpenChange(false);
                } catch (caught) {
                  const mapped = mapDeleteRoleError(
                    isAppError(caught) ? caught : null,
                  );
                  toast.error(t(mapped.key));
                }
              }}
            >
              {t("roles.delete.confirm")}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
