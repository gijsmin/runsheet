import { useTranslation } from "@runsheet/i18n";
import {
  WorkspacePaneBody,
  WorkspacePaneFooter,
} from "@runsheet/ui/components/layout/workspace";
import { Button } from "@runsheet/ui/components/ui/button";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { isAppError } from "@/lib/app-error";
import type { useRoleDetail } from "@/modules/workspaces/roles/api/use-role-detail";
import { useUpdateRolePermissions } from "@/modules/workspaces/roles/api/use-update-role-permissions";
import { buildPermissionSetDiff } from "@/modules/workspaces/roles/lib/permission-set-diff";
import { mapUpdateRolePermissionsError } from "@/modules/workspaces/roles/lib/role-error-map";
import type { RoleScopeValue } from "@/modules/workspaces/roles/lib/scope-aware-key-filter";
import { PermissionDraftEditor } from "./permission-draft-editor";

type Role = NonNullable<ReturnType<typeof useRoleDetail>["role"]>;

/** Permissions tab: draft editor + pending-changes save bar. */
export const RoleDetailPermissionsTab = ({
  workspaceSlug,
  role,
  permissions,
  canEdit,
}: {
  workspaceSlug: string;
  role: Role;
  permissions: readonly {
    key: string;
    label: string;
    description: string;
    category: string;
  }[];
  canEdit: boolean;
}) => {
  const t = useTranslation();
  const navigate = useNavigate();
  const mutation = useUpdateRolePermissions();
  const [draft, setDraft] = useState<Set<string>>(
    () => new Set(role.permissions.map((permission) => permission.key)),
  );
  const savedKeys = useMemo(
    () => role.permissions.map((permission) => permission.key),
    [role.permissions],
  );
  const savedSet = useMemo(() => new Set(savedKeys), [savedKeys]);
  const diff = buildPermissionSetDiff({
    savedPermissionKeys: savedKeys,
    pendingPermissionKeys: [...draft],
  });
  const pendingCount = diff.added.length + diff.removed.length;

  useEffect(() => {
    setDraft(new Set(savedKeys));
  }, [savedKeys]);

  return (
    <form
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={async (event) => {
        event.preventDefault();
        if (pendingCount === 0 || !canEdit) return;
        try {
          await mutation.updateRolePermissions(role.id, diff.final);
          toast.success(t("roles.permissions.saved"));
        } catch (caught) {
          const mapped = mapUpdateRolePermissionsError(
            isAppError(caught) ? caught : null,
          );
          if (mapped.linkTarget === "assigned-users") {
            toast.error(t(mapped.key), {
              action: {
                label: t("roles.delete.openAssignedUsers"),
                onClick: () => {
                  void navigate({
                    to: "/$workspaceSlug/settings/roles/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}",
                    params: {
                      workspaceSlug,
                      drawerSegment: role.id,
                      drawerDetailSegment: "assigned-users",
                      drawerTabSegment: undefined,
                    },
                  });
                },
              },
            });
          } else {
            toast.error(t(mapped.key));
          }
        }
      }}
    >
      <WorkspacePaneBody className="grid gap-3 p-[22px]">
        <PermissionDraftEditor
          permissions={permissions}
          roleScope={role.scope as RoleScopeValue}
          selectedPermissionKeys={draft}
          onSelectedPermissionKeysChange={setDraft}
          canEdit={canEdit}
        />
      </WorkspacePaneBody>
      {pendingCount > 0 && canEdit ? (
        <WorkspacePaneFooter
          role="region"
          aria-label={t("roles.permissions.pendingRegion")}
          className="justify-between px-5"
        >
          <span className="text-sm font-medium">
            {t("roles.permissions.pendingChanges", { count: pendingCount })}
          </span>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setDraft(new Set(savedSet))}
            >
              {t("roles.permissions.discard")}
            </Button>
            <Button type="submit" size="sm" disabled={mutation.fetching}>
              {mutation.fetching
                ? t("roles.permissions.saving")
                : t("roles.permissions.save")}
            </Button>
          </div>
        </WorkspacePaneFooter>
      ) : null}
    </form>
  );
};
