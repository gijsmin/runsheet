import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import {
  WorkspacePaneBody,
  WorkspacePaneFooter,
} from "@runsheet/ui/components/layout/workspace";
import { Button } from "@runsheet/ui/components/ui/button";
import { useNavigate } from "@tanstack/react-router";
import { SaveIcon } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { isAppError } from "@/lib/app-error";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";
import { useCreateRole } from "@/modules/workspaces/roles/api/use-create-role";
import { usePermissionCatalog } from "@/modules/workspaces/roles/api/use-permission-catalog";
import { useRoleDetail } from "@/modules/workspaces/roles/api/use-role-detail";
import { useRoles } from "@/modules/workspaces/roles/api/use-roles";
import { DiscardRoleCreateDialog } from "@/modules/workspaces/roles/components/role-create-drawer/discard-role-create-dialog";
import { RoleCreateFormFields } from "@/modules/workspaces/roles/components/role-create-drawer/role-create-form-fields";
import { RoleCreatePaneHeader } from "@/modules/workspaces/roles/components/role-create-drawer/role-create-pane-header";
import { getDuplicateRoleName } from "@/modules/workspaces/roles/lib/duplicate-name-suffix";
import { validateRoleCreateDraft } from "@/modules/workspaces/roles/lib/role-create-draft";
import { mapCreateRoleError } from "@/modules/workspaces/roles/lib/role-error-map";
import type { RoleScopeValue } from "@/modules/workspaces/roles/lib/scope-aware-key-filter";
import { filterPermissionsForRoleScope } from "@/modules/workspaces/roles/lib/scope-aware-key-filter";

type RoleCreatePaneProps = {
  workspace: ActiveWorkspace;
  sourceId?: string | undefined;
  initialScope?: "workspace" | "event" | undefined;
  onClose?: (() => void) | undefined;
};

/** Create/duplicate-role content for the workspace `WorkspaceSide` pane (header +
 *  scrollable form + pinned action footer). Mounted/unmounted by
 *  `WorkspaceDetailLayout`. */
export const RoleCreatePane = ({
  workspace,
  sourceId,
  initialScope,
  onClose,
}: RoleCreatePaneProps) => {
  const t = useTranslation();
  const navigate = useNavigate();
  const mode = sourceId ? "duplicate" : "create";
  const source = useRoleDetail(workspace.id, sourceId ?? null);
  const roles = useRoles(workspace.id, { includeDeleted: false });
  const catalog = usePermissionCatalog(workspace.id);
  const mutation = useCreateRole(workspace.id);
  const defaultScope: RoleScopeValue =
    initialScope === "event" ? "EVENT" : "WORKSPACE";
  const [scope, setScope] = useState<RoleScopeValue>(defaultScope);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [permissionKeys, setPermissionKeys] = useState<Set<string>>(
    () => new Set(),
  );
  const [prefilled, setPrefilled] = useState(false);
  const [discardConfirmOpen, setDiscardConfirmOpen] = useState(false);
  const isDuplicate = mode === "duplicate";
  const sourceRole = source.role;
  const isDeletedSource = Boolean(sourceRole?.isDeleted);
  const dirty =
    name.trim().length > 0 ||
    description.trim().length > 0 ||
    permissionKeys.size > 0;

  const changeScope = useCallback(
    (nextScope: RoleScopeValue) => {
      setScope(nextScope);
      setPermissionKeys((current) => {
        const allowedKeys = new Set(
          filterPermissionsForRoleScope(catalog.permissions, nextScope).map(
            (permission) => permission.key,
          ),
        );
        return new Set([...current].filter((key) => allowedKeys.has(key)));
      });
    },
    [catalog.permissions],
  );

  useEffect(() => {
    setScope(defaultScope);
    setName("");
    setDescription("");
    setPermissionKeys(new Set());
    setPrefilled(false);
  }, [defaultScope, sourceId]);

  useEffect(() => {
    if (!sourceRole || prefilled) return;
    setScope(sourceRole.scope);
    setName(
      getDuplicateRoleName(
        sourceRole.name,
        roles.roles
          .filter(
            (role) =>
              !role.isDeleted &&
              role.scope === sourceRole.scope &&
              role.id !== sourceRole.id,
          )
          .map((role) => role.name),
      ),
    );
    setDescription(sourceRole.description ?? "");
    setPermissionKeys(
      new Set(sourceRole.permissions.map((permission) => permission.key)),
    );
    setPrefilled(true);
  }, [prefilled, roles.roles, sourceRole]);

  const close = () => {
    if (onClose) {
      onClose();
      return;
    }
    void navigate({
      to: "/$workspaceSlug/settings/roles/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}",
      params: {
        workspaceSlug: workspace.slug,
        drawerSegment: undefined,
        drawerDetailSegment: undefined,
        drawerTabSegment: undefined,
      },
    });
  };

  const requestClose = () => {
    if (dirty) {
      setDiscardConfirmOpen(true);
      return;
    }
    close();
  };

  const submit = async () => {
    const validation = validateRoleCreateDraft({ name, description });
    if (!validation.ok) {
      toast.error(t(validation.errorKey));
      return;
    }
    try {
      const created = await mutation.createRole({
        scope,
        name: validation.value.name,
        description: validation.value.description,
        permissionKeys: [...permissionKeys],
      });
      toast.success(t("roles.create.created"));
      if (created) {
        await navigate({
          to: "/$workspaceSlug/settings/roles/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}",
          params: {
            workspaceSlug: workspace.slug,
            drawerSegment: created.id,
            drawerDetailSegment: undefined,
            drawerTabSegment: undefined,
          },
          replace: true,
        });
      }
    } catch (caught) {
      const mapped = mapCreateRoleError(isAppError(caught) ? caught : null);
      toast.error(t(mapped.key));
    }
  };

  return (
    <>
      <RoleCreatePaneHeader mode={mode} onRequestClose={requestClose} />
      {isDeletedSource ? (
        <WorkspacePaneBody className="p-5">
          <AlertMessage title={t("roles.duplicate.deletedTitle")}>
            {t("roles.duplicate.deletedDescription")}
          </AlertMessage>
        </WorkspacePaneBody>
      ) : (
        <form
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <WorkspacePaneBody className="flex flex-col gap-5 p-5">
            <RoleCreateFormFields
              description={description}
              isDuplicate={isDuplicate}
              name={name}
              permissionKeys={permissionKeys}
              permissions={catalog.permissions}
              scope={scope}
              onDescriptionChange={setDescription}
              onNameChange={setName}
              onPermissionKeysChange={setPermissionKeys}
              onScopeChange={changeScope}
            />
          </WorkspacePaneBody>
          <WorkspacePaneFooter className="justify-end">
            <Button type="button" variant="outline" onClick={requestClose}>
              {t("roles.create.discard")}
            </Button>
            <Button type="submit" disabled={mutation.fetching}>
              <SaveIcon data-icon="inline-start" aria-hidden="true" />
              {mutation.fetching
                ? t("roles.create.submitting")
                : t("roles.create.submit")}
            </Button>
          </WorkspacePaneFooter>
        </form>
      )}
      <DiscardRoleCreateDialog
        fetching={mutation.fetching}
        open={discardConfirmOpen}
        onOpenChange={(nextOpen) => {
          if (!mutation.fetching) setDiscardConfirmOpen(nextOpen);
        }}
        onCancel={() => setDiscardConfirmOpen(false)}
        onDiscard={close}
      />
    </>
  );
};
