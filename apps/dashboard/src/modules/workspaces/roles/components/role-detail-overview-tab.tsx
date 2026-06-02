import { useTranslation } from "@runsheet/i18n";
import {
  WorkspacePaneBody,
  WorkspacePaneFooter,
} from "@runsheet/ui/components/layout/workspace";
import { Button } from "@runsheet/ui/components/ui/button";
import { SaveIcon } from "lucide-react";
import type { KeyboardEvent } from "react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { isAppError } from "@/lib/app-error";
import {
  canRestoreWorkspaceRoles,
  canUpdateWorkspaceRoles,
} from "@/lib/permissions";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";
import { useRestoreRole } from "@/modules/workspaces/roles/api/use-restore-role";
import type { useRoleDetail } from "@/modules/workspaces/roles/api/use-role-detail";
import { useUpdateRole } from "@/modules/workspaces/roles/api/use-update-role";
import {
  mapRestoreRoleError,
  mapUpdateRoleError,
} from "@/modules/workspaces/roles/lib/role-error-map";
import { RoleOverviewDetails } from "./role-detail-overview-tab/role-overview-details";
import { RoleOverviewFields } from "./role-detail-overview-tab/role-overview-fields";
import { RoleRestoreDialog } from "./role-detail-overview-tab/role-restore-dialog";

type Role = NonNullable<ReturnType<typeof useRoleDetail>["role"]>;

/** Overview tab: name/description edit + a read-only details list and restore dialog. */
export const RoleDetailOverviewTab = ({
  workspace,
  role,
}: {
  workspace: ActiveWorkspace;
  role: Role;
}) => {
  const t = useTranslation();
  const update = useUpdateRole();
  const restore = useRestoreRole();
  const [name, setName] = useState(role.name);
  const [description, setDescription] = useState(role.description ?? "");
  const [restoreOpen, setRestoreOpen] = useState(false);
  const canEdit =
    !role.isSystem &&
    !role.isDeleted &&
    canUpdateWorkspaceRoles(workspace.permissions);
  const canRestore =
    role.isDeleted && canRestoreWorkspaceRoles(workspace.permissions);
  const readOnlyReason = canEdit
    ? null
    : role.isSystem
      ? "system"
      : "permission";
  const isDirty =
    name.trim() !== role.name ||
    description.trim() !== (role.description ?? "");

  useEffect(() => {
    setName(role.name);
    setDescription(role.description ?? "");
  }, [role.description, role.name]);

  const submit = async () => {
    if (!canEdit || !isDirty) return;
    try {
      await update.updateRole(role.id, {
        name: name.trim(),
        description: description.trim() || null,
      });
      toast.success(t("roles.overview.saved"));
    } catch (caught) {
      const mapped = mapUpdateRoleError(isAppError(caught) ? caught : null);
      toast.error(t(mapped.key));
    }
  };

  return (
    <form
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
      onKeyDown={(event) => handleFormShortcut(event, submit)}
    >
      <WorkspacePaneBody className="flex flex-col gap-6 p-[22px]">
        <RoleOverviewFields
          name={name}
          description={description}
          roleName={role.name}
          roleDescription={role.description}
          canEdit={canEdit}
          readOnlyReason={readOnlyReason}
          onNameChange={setName}
          onDescriptionChange={setDescription}
        />

        <RoleOverviewDetails
          role={role}
          canRestore={canRestore}
          onRestore={() => setRestoreOpen(true)}
        />
      </WorkspacePaneBody>
      {canEdit && isDirty ? (
        <WorkspacePaneFooter
          role="region"
          aria-label={t("roles.overview.pendingRegion")}
          className="justify-between px-5"
        >
          <span className="text-sm font-medium">
            {t("roles.overview.pendingChanges")}
          </span>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setName(role.name);
                setDescription(role.description ?? "");
              }}
            >
              {t("roles.overview.discard")}
            </Button>
            <Button type="submit" size="sm" disabled={update.fetching}>
              <SaveIcon data-icon="inline-start" aria-hidden="true" />
              {update.fetching
                ? t("roles.overview.saving")
                : t("roles.overview.save")}
            </Button>
          </div>
        </WorkspacePaneFooter>
      ) : null}
      <RoleRestoreDialog
        open={restoreOpen}
        fetching={restore.fetching}
        onOpenChange={setRestoreOpen}
        onConfirm={async () => {
          try {
            await restore.restoreRole(role.id);
            toast.success(t("roles.restore.success"));
            setRestoreOpen(false);
          } catch (caught) {
            const mapped = mapRestoreRoleError(
              isAppError(caught) ? caught : null,
            );
            toast.error(t(mapped.key));
          }
        }}
      />
    </form>
  );
};

const handleFormShortcut = (
  event: KeyboardEvent<HTMLFormElement>,
  submit: () => void | Promise<void>,
) => {
  if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
    event.preventDefault();
    void submit();
  }
};
