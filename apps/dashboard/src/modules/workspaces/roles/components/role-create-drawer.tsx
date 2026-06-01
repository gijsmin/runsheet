import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import {
  WorkspacePaneBody,
  WorkspacePaneFooter,
} from "@runsheet/ui/components/layout/workspace";
import { WorkspaceCloseButton } from "@runsheet/ui/components/layout/workspace-topbar";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@runsheet/ui/components/ui/dialog";
import { Input } from "@runsheet/ui/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@runsheet/ui/components/ui/select";
import { Textarea } from "@runsheet/ui/components/ui/textarea";
import { useNavigate } from "@tanstack/react-router";
import { ChevronLeftIcon, SaveIcon } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { isAppError } from "@/lib/app-error";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";
import { useCreateRole } from "@/modules/workspaces/roles/api/use-create-role";
import { usePermissionCatalog } from "@/modules/workspaces/roles/api/use-permission-catalog";
import { useRoleDetail } from "@/modules/workspaces/roles/api/use-role-detail";
import { useRoles } from "@/modules/workspaces/roles/api/use-roles";
import { getDuplicateRoleName } from "@/modules/workspaces/roles/lib/duplicate-name-suffix";
import { mapCreateRoleError } from "@/modules/workspaces/roles/lib/role-error-map";
import { filterPermissionsForRoleScope } from "@/modules/workspaces/roles/lib/scope-aware-key-filter";
import { PermissionDraftEditor } from "./permission-draft-editor";
import { RoleScopeBadge } from "./role-badges";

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
  const defaultScope = initialScope === "event" ? "EVENT" : "WORKSPACE";
  const [scope, setScope] = useState<"WORKSPACE" | "EVENT">(defaultScope);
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
    (nextScope: "WORKSPACE" | "EVENT") => {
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
    const trimmedName = name.trim();
    if (trimmedName.length < 1 || trimmedName.length > 60) {
      toast.error(t("roles.errors.roleNameInvalid"));
      return;
    }
    if (description.trim().length > 500) {
      toast.error(t("roles.errors.roleDescriptionTooLong"));
      return;
    }
    try {
      const created = await mutation.createRole({
        scope,
        name: trimmedName,
        description: description.trim() || null,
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
      <button
        type="button"
        onClick={requestClose}
        className="flex h-11 shrink-0 items-center gap-1 border-border-1 border-b px-3 font-medium text-sm text-text-2 transition-colors hover:text-foreground lg:hidden"
      >
        <ChevronLeftIcon className="-ml-1 size-4" aria-hidden="true" />
        {t("roles.drawer.back")}
      </button>
      <div className="shrink-0 border-border-1 border-b px-5 py-4">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="font-semibold text-base">
              {isDuplicate
                ? t("roles.duplicate.title")
                : t("roles.create.title")}
            </h2>
            <p className="text-xs text-text-3">
              {isDuplicate
                ? t("roles.duplicate.description")
                : t("roles.create.description")}
            </p>
          </div>
          <WorkspaceCloseButton
            onClick={requestClose}
            label={t("roles.drawer.close")}
            className="hidden lg:inline-flex"
          />
        </div>
      </div>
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
            <div className="grid gap-1.5 text-sm">
              <label className="font-medium" htmlFor="role-create-scope">
                {t("roles.create.scopeLabel")}
              </label>
              {isDuplicate ? (
                <div className="flex items-center gap-2">
                  <RoleScopeBadge scope={scope} />
                  <span className="text-xs text-text-3">
                    {t("roles.create.scopeLocked")}
                  </span>
                </div>
              ) : (
                <Select
                  value={scope}
                  onValueChange={(value) =>
                    changeScope(value as "WORKSPACE" | "EVENT")
                  }
                >
                  <SelectTrigger id="role-create-scope">
                    {scope === "WORKSPACE"
                      ? t("roles.scope.workspace")
                      : t("roles.scope.event")}
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="WORKSPACE">
                      {t("roles.scope.workspace")}
                    </SelectItem>
                    <SelectItem value="EVENT">
                      {t("roles.scope.event")}
                    </SelectItem>
                  </SelectContent>
                </Select>
              )}
            </div>
            <div className="grid gap-1.5 text-sm">
              <label className="font-medium" htmlFor="role-create-name">
                {t("roles.create.nameLabel")}
              </label>
              <Input
                id="role-create-name"
                value={name}
                maxLength={60}
                placeholder={t("roles.create.namePlaceholder")}
                onChange={(event) => setName(event.currentTarget.value)}
              />
            </div>
            <div className="grid gap-1.5 text-sm">
              <label className="font-medium" htmlFor="role-create-description">
                {t("roles.create.descriptionLabel")}
              </label>
              <Textarea
                id="role-create-description"
                value={description}
                maxLength={500}
                placeholder={t("roles.create.descriptionPlaceholder")}
                onChange={(event) => setDescription(event.currentTarget.value)}
              />
            </div>
            <section className="grid gap-3">
              <h2 className="text-xs font-semibold tracking-[0.08em] text-text-3 uppercase">
                {t("roles.tabs.permissions")}
              </h2>
              <PermissionDraftEditor
                permissions={catalog.permissions}
                roleScope={scope}
                selectedPermissionKeys={permissionKeys}
                onSelectedPermissionKeysChange={setPermissionKeys}
                canEdit={true}
              />
            </section>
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
      <Dialog
        open={discardConfirmOpen}
        onOpenChange={(nextOpen) => {
          if (!mutation.fetching) setDiscardConfirmOpen(nextOpen);
        }}
      >
        <DialogContent
          showCloseButton={false}
          className="gap-5 p-5 sm:max-w-md"
        >
          <DialogHeader className="gap-1.5">
            <DialogTitle className="text-sm leading-5 font-semibold">
              {t("roles.create.unsavedTitle")}
            </DialogTitle>
            <DialogDescription className="text-xs leading-5 text-text-2">
              {t("roles.create.unsavedDescription")}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 border-t border-border-1 pt-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={mutation.fetching}
              onClick={() => setDiscardConfirmOpen(false)}
            >
              {t("common.cancel")}
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={mutation.fetching}
              onClick={close}
            >
              {t("roles.create.discard")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
