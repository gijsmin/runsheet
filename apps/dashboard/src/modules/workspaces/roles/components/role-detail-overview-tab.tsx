import { useTranslation } from "@runsheet/i18n";
import {
  WorkspacePaneBody,
  WorkspacePaneFooter,
} from "@runsheet/ui/components/layout/workspace";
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
import { Input } from "@runsheet/ui/components/ui/input";
import { Textarea } from "@runsheet/ui/components/ui/textarea";
import { RotateCcwIcon, SaveIcon } from "lucide-react";
import type { KeyboardEvent, ReactNode } from "react";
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
import { formatDate } from "@/modules/workspaces/roles/lib/role-detail-formatting";
import {
  mapRestoreRoleError,
  mapUpdateRoleError,
} from "@/modules/workspaces/roles/lib/role-error-map";
import { RoleScopeBadge, RoleTypeBadge } from "./role-badges";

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
        <div className="grid gap-4">
          <div className="grid gap-1.5 text-xs">
            <label
              className="text-xxs font-medium text-text-3"
              htmlFor="role-overview-name"
            >
              {t("roles.overview.nameLabel")}
            </label>
            {canEdit ? (
              <Input
                id="role-overview-name"
                value={name}
                disabled={!canEdit}
                aria-disabled={!canEdit}
                maxLength={60}
                className="h-8 rounded-md text-xs"
                onChange={(event) => setName(event.currentTarget.value)}
              />
            ) : (
              <div className="py-1.5 text-xs text-foreground">{role.name}</div>
            )}
          </div>
          <div className="grid gap-1.5 text-xs">
            <label
              className="text-xxs font-medium text-text-3"
              htmlFor="role-overview-description"
            >
              {t("roles.overview.descriptionLabel")}
            </label>
            {canEdit ? (
              <Textarea
                id="role-overview-description"
                value={description}
                disabled={!canEdit}
                aria-disabled={!canEdit}
                maxLength={500}
                className="min-h-16 rounded-md text-xs"
                onChange={(event) => setDescription(event.currentTarget.value)}
              />
            ) : (
              <div className="py-1.5 text-xs leading-5 text-text-2">
                {role.description || t("roles.table.noDescription")}
              </div>
            )}
          </div>
          {!canEdit ? (
            <p className="text-xs text-text-3">
              {role.isSystem
                ? t("roles.overview.readOnlySystem")
                : t("roles.overview.noPermission")}
            </p>
          ) : null}
        </div>

        <section className="grid gap-3">
          <h2 className="text-xs font-semibold tracking-[0.08em] text-text-3 uppercase">
            {t("roles.overview.details")}
          </h2>
          <dl className="overflow-hidden rounded-lg border border-border-1 bg-surface text-xs">
            <DetailRow label={t("roles.overview.type")}>
              <RoleTypeBadge isSystem={role.isSystem} />
            </DetailRow>
            <DetailRow label={t("roles.overview.scope")}>
              <RoleScopeBadge scope={role.scope} />
            </DetailRow>
            <DetailRow label={t("roles.overview.permissions")}>
              {role.permissions.length}
            </DetailRow>
            <DetailRow label={t("roles.overview.assignedUsers")}>
              {role.assignedMemberCount}
            </DetailRow>
            <DetailRow label={t("roles.overview.lastUpdated")}>
              {formatDate(role.updatedAt)}
            </DetailRow>
            <DetailRow label={t("roles.overview.status")}>
              <div className="flex flex-wrap items-center gap-2">
                <span>
                  {role.isSystem
                    ? t("roles.overview.statusSystem")
                    : role.isDeleted
                      ? t("roles.overview.statusDeleted", {
                          date: formatDate(role.updatedAt),
                        })
                      : t("roles.overview.statusCustom")}
                </span>
                {role.isDeleted &&
                canRestoreWorkspaceRoles(workspace.permissions) ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={() => setRestoreOpen(true)}
                  >
                    <RotateCcwIcon
                      data-icon="inline-start"
                      aria-hidden="true"
                    />
                    {t("roles.drawer.restore")}
                  </Button>
                ) : null}
              </div>
            </DetailRow>
          </dl>
        </section>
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
      <Dialog open={restoreOpen} onOpenChange={setRestoreOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("roles.restore.title")}</DialogTitle>
            <DialogDescription>
              {t("roles.restore.description")}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>
              {t("common.cancel")}
            </DialogClose>
            <Button
              type="button"
              disabled={restore.fetching}
              onClick={async () => {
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
            >
              {t("roles.restore.confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </form>
  );
};

const DetailRow = ({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) => (
  <div className="grid grid-cols-[10rem_minmax(0,1fr)] items-center gap-3 border-border-1 border-t px-4 py-2.5 first:border-t-0">
    <dt className="text-text-3">{label}</dt>
    <dd className="min-w-0">{children}</dd>
  </div>
);

const handleFormShortcut = (
  event: KeyboardEvent<HTMLFormElement>,
  submit: () => void | Promise<void>,
) => {
  if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
    event.preventDefault();
    void submit();
  }
};
