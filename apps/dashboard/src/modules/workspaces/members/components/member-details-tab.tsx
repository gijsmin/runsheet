import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { Dialog } from "@runsheet/ui/components/ui/dialog";
import { Input } from "@runsheet/ui/components/ui/input";
import { Trash2Icon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  DangerZone,
  DestructiveConfirmationDialogContent,
  DrawerSection,
} from "@/components/drawer/drawer-section";
import {
  DrawerRoleCard,
  type DrawerRoleOption,
} from "@/components/drawer/member-drawer-role-card";
import { extractAppError, isAppError } from "@/lib/app-error";
import {
  canRemoveWorkspaceMembers,
  canUpdateWorkspaceMembers,
} from "@/lib/permissions";
import { useEventRoleOptions } from "@/modules/workspaces/access/api/use-event-role-options";
import { useWorkspaceRoleOptions } from "@/modules/workspaces/access/api/use-workspace-role-options";
import {
  getAssignableWorkspaceRoles,
  isCallerOwner,
} from "@/modules/workspaces/access/lib/role-visibility";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";
import { useRemoveWorkspaceMember } from "@/modules/workspaces/members/api/use-remove-workspace-member";
import { useUpdateWorkspaceMember } from "@/modules/workspaces/members/api/use-update-workspace-member";
import { useUpdateWorkspaceMemberRole } from "@/modules/workspaces/members/api/use-update-workspace-member-role";
import type { WorkspaceMemberDetail } from "@/modules/workspaces/members/api/use-workspace-members";
import { MemberEventAccessCard } from "@/modules/workspaces/members/components/member-event-access-card";
import {
  mapRemoveMemberError,
  mapRoleChangeError,
} from "@/modules/workspaces/members/lib/member-error-map";
import { formatUserName } from "@/modules/workspaces/members/lib/member-row-model";
import { getWorkspaceRoleDescription } from "@/modules/workspaces/roles/lib/role-display";

/** Details tab inside the member drawer: workspace role + event access + remove action. */
export const MemberDetailsTab = ({
  workspace,
  member,
  viewerId,
  activeOwnerCount,
  onSuccess,
}: {
  workspace: ActiveWorkspace;
  member: WorkspaceMemberDetail;
  viewerId: string;
  activeOwnerCount: number;
  onSuccess: () => void;
}) => {
  const t = useTranslation();
  const workspaceRoles = useWorkspaceRoleOptions(workspace.id);
  const eventRoles = useEventRoleOptions(workspace.id);

  const isSelf = member.user.id === viewerId;
  const targetIsOwner = member.role.key === "owner";
  const targetIsLastOwner = targetIsOwner && activeOwnerCount <= 1;
  const callerIsOwner = isCallerOwner(workspace.role?.key);
  const canUpdateRole =
    canUpdateWorkspaceMembers(workspace.permissions) &&
    !isSelf &&
    !targetIsLastOwner &&
    (!targetIsOwner || callerIsOwner);
  const canRemove =
    canRemoveWorkspaceMembers(workspace.permissions) &&
    !isSelf &&
    !targetIsLastOwner &&
    (!targetIsOwner || callerIsOwner);
  const removeDisabledReasons = [
    isSelf ? t("members.remove.selfDisabled") : null,
    targetIsLastOwner ? t("members.remove.lastOwnerDisabled") : null,
    targetIsOwner && !callerIsOwner
      ? t("members.workspaceRole.ownerTarget")
      : null,
  ].filter(Boolean);

  const canEditTitle = canUpdateWorkspaceMembers(workspace.permissions);

  return (
    <div className="pb-6">
      <WorkspaceRoleCard
        currentRole={member.role}
        memberId={member.id}
        currentRoleId={member.role.id}
        roles={getAssignableWorkspaceRoles(
          workspaceRoles.roles,
          workspace.role?.key,
        )}
        disabled={!canUpdateRole}
        onSuccess={onSuccess}
      />
      <MemberTitleCard
        memberId={member.id}
        currentTitle={member.title ?? null}
        disabled={!canEditTitle}
        onSuccess={onSuccess}
      />
      <MemberEventAccessCard
        workspace={workspace}
        member={member}
        eventRoles={eventRoles.roles}
        onSuccess={onSuccess}
      />
      {!isSelf ? (
        <RemoveMemberAction
          member={member}
          memberId={member.id}
          disabled={!canRemove}
          disabledReason={
            removeDisabledReasons.length > 0
              ? removeDisabledReasons.join(" ")
              : undefined
          }
          onSuccess={onSuccess}
        />
      ) : null}
    </div>
  );
};

const WorkspaceRoleCard = ({
  currentRole,
  memberId,
  currentRoleId,
  roles,
  disabled,
  onSuccess,
}: {
  currentRole: DrawerRoleOption;
  memberId: string;
  currentRoleId: string;
  roles: readonly DrawerRoleOption[];
  disabled: boolean;
  onSuccess: () => void;
}) => {
  const t = useTranslation();
  const { updateWorkspaceMemberRole, fetching } =
    useUpdateWorkspaceMemberRole();
  const [error, setError] = useState<string | null>(null);
  const selectedRole =
    roles.find((role) => role.id === currentRoleId) ?? currentRole;

  return (
    <DrawerSection title={t("members.workspaceRole.title")}>
      <DrawerRoleCard
        role={selectedRole}
        roles={roles}
        disabled={disabled}
        busy={fetching}
        description={getWorkspaceRoleDescription(selectedRole, t)}
        onRoleChange={(roleId) => {
          if (roleId === currentRoleId) return;
          void updateWorkspaceMemberRole(memberId, roleId)
            .then(() => {
              toast.success(t("members.workspaceRole.updated"));
              setError(null);
              onSuccess();
            })
            .catch((caught) => {
              const appError = isAppError(caught)
                ? caught
                : extractAppError(caught);
              setError(t(mapRoleChangeError(appError)));
            });
        }}
      />
      {error ? <p className="mt-2 text-sm text-destructive">{error}</p> : null}
    </DrawerSection>
  );
};

const MEMBER_TITLE_MAX = 80;

/** Inline editor for a member's free-text title (job title / team). */
const MemberTitleCard = ({
  memberId,
  currentTitle,
  disabled,
  onSuccess,
}: {
  memberId: string;
  currentTitle: string | null;
  disabled: boolean;
  onSuccess: () => void;
}) => {
  const t = useTranslation();
  const { updateWorkspaceMember, fetching } = useUpdateWorkspaceMember();
  const [value, setValue] = useState(currentTitle ?? "");
  const [error, setError] = useState<string | null>(null);

  const trimmed = value.trim();
  const baseline = currentTitle ?? "";
  const isDirty = trimmed !== baseline;

  const save = () => {
    if (!isDirty || disabled) return;
    void updateWorkspaceMember(memberId, trimmed.length > 0 ? trimmed : null)
      .then(() => {
        toast.success(t("members.memberTitle.updated"));
        setValue(trimmed);
        setError(null);
        onSuccess();
      })
      .catch(() => {
        setError(t("members.memberTitle.error"));
      });
  };

  return (
    <DrawerSection title={t("members.memberTitle.title")}>
      <div className="flex items-center gap-2">
        <Input
          value={value}
          disabled={disabled || fetching}
          maxLength={MEMBER_TITLE_MAX}
          placeholder={t("members.memberTitle.placeholder")}
          aria-label={t("members.memberTitle.title")}
          className="h-8 text-sm"
          onChange={(changeEvent) => setValue(changeEvent.target.value)}
          onKeyDown={(keyEvent) => {
            if (keyEvent.key === "Enter") {
              keyEvent.preventDefault();
              save();
            }
          }}
        />
        <Button
          type="button"
          size="sm"
          disabled={disabled || fetching || !isDirty}
          onClick={save}
        >
          {t("members.memberTitle.save")}
        </Button>
      </div>
      <p className="mt-1.5 text-text-3 text-xs">
        {t("members.memberTitle.helper")}
      </p>
      {error ? <p className="mt-2 text-destructive text-sm">{error}</p> : null}
    </DrawerSection>
  );
};

const RemoveMemberAction = ({
  member,
  memberId,
  disabled,
  disabledReason,
  onSuccess,
}: {
  member: WorkspaceMemberDetail;
  memberId: string;
  disabled: boolean;
  disabledReason: string | undefined;
  onSuccess: () => void;
}) => {
  const t = useTranslation();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { removeWorkspaceMember, fetching } = useRemoveWorkspaceMember();

  return (
    <DangerZone
      description={disabledReason ?? t("members.remove.dangerDescription")}
      error={error}
      button={
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="gap-1 border-destructive/20 bg-destructive/5 text-destructive hover:bg-destructive/10"
          disabled={disabled || fetching}
          onClick={() => setOpen(true)}
        >
          <Trash2Icon className="size-3.5" aria-hidden="true" />
          {t("members.remove.button")}
        </Button>
      }
    >
      <Dialog open={open} onOpenChange={setOpen}>
        <DestructiveConfirmationDialogContent
          title={t("members.remove.title")}
          description={
            <>
              {t("members.remove.descriptionPrefix")}{" "}
              <strong className="font-semibold text-foreground">
                {formatUserName(member.user)}
              </strong>{" "}
              {t("members.remove.descriptionSuffix")}
            </>
          }
          entity={{
            name: formatUserName(member.user),
            email: member.user.email,
            seed: member.user.email,
            imageUrl: member.user.avatar?.url,
          }}
          confirmLabel={t("members.remove.confirm")}
          confirmDisabled={fetching}
          onConfirm={() => {
            void removeWorkspaceMember(memberId)
              .then(() => {
                toast.success(t("members.remove.success"));
                setOpen(false);
                setError(null);
                onSuccess();
              })
              .catch((caught) => {
                const appError = isAppError(caught)
                  ? caught
                  : extractAppError(caught);
                setError(t(mapRemoveMemberError(appError)));
              });
          }}
        />
      </Dialog>
    </DangerZone>
  );
};
