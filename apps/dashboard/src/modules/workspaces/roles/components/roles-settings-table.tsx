import { useTranslation } from "@runsheet/i18n";
import { EmptyStateCard } from "@runsheet/ui/components/feedback/empty-state-card";
import { Badge } from "@runsheet/ui/components/ui/badge";
import { cn } from "@runsheet/ui/lib/utils";
import { Link } from "@tanstack/react-router";
import { ChevronRightIcon, ShieldIcon, UsersIcon } from "lucide-react";
import type { WorkspaceRoleRow } from "@/modules/workspaces/roles/api/use-roles";
import { getPermissionCountDenominator } from "@/modules/workspaces/roles/lib/role-permission-count";
import { RoleTypeBadge } from "./role-badges";

type Translate = ReturnType<typeof useTranslation>;

export type RoleRow = WorkspaceRoleRow & { group: "system" | "custom" };

export const RoleTable = ({
  workspaceSlug,
  selectedRoleId,
  systemRows,
  customRows,
  permissionCatalog,
}: {
  workspaceSlug: string;
  selectedRoleId?: string | null | undefined;
  systemRows: RoleRow[];
  customRows: RoleRow[];
  permissionCatalog: readonly { key: string }[];
}) => {
  const t = useTranslation();
  return (
    <section
      aria-label={t("roles.list.title")}
      className="overflow-x-auto border-border-1 border-t"
    >
      <div className="md:min-w-max">
        <div className="hidden grid-cols-[minmax(18rem,2fr)_9rem_9rem_minmax(14rem,1fr)_9rem] items-center gap-4 border-border-1 border-b bg-surface-2 px-5 py-3 text-or font-semibold tracking-[0.08em] text-text-1 uppercase md:grid">
          <div>{t("roles.table.role")}</div>
          <div>{t("roles.table.type")}</div>
          <div>{t("roles.table.assignedUsers")}</div>
          <div>{t("roles.table.permissions")}</div>
          <div>{t("roles.table.updated")}</div>
        </div>
        <RoleSectionHeader
          title={t("roles.list.systemSection")}
          count={systemRows.length}
        />
        {systemRows.map((role) => (
          <RoleTableRow
            key={role.id}
            role={role}
            workspaceSlug={workspaceSlug}
            selected={role.id === selectedRoleId}
            permissionCatalog={permissionCatalog}
          />
        ))}
        <RoleSectionHeader
          title={t("roles.list.customSection")}
          count={customRows.length}
        />
        {customRows.length > 0 ? (
          customRows.map((role) => (
            <RoleTableRow
              key={role.id}
              role={role}
              workspaceSlug={workspaceSlug}
              selected={role.id === selectedRoleId}
              permissionCatalog={permissionCatalog}
            />
          ))
        ) : (
          <EmptyStateCard
            variant="plain"
            size="compact"
            icon={ShieldIcon}
            title={t("roles.list.customEmptyTitle")}
            description={t("roles.list.customEmptyDescription")}
          />
        )}
      </div>
    </section>
  );
};

export const RoleTableSkeleton = () => (
  <div className="overflow-x-auto border-border-1 border-t">
    <div className="md:min-w-max">
      {["a", "b", "c", "d", "e", "f"].map((rowKey) => (
        <div
          key={rowKey}
          className="grid h-[66px] grid-cols-[minmax(18rem,2fr)_9rem_9rem_minmax(14rem,1fr)_9rem] items-center gap-4 border-border-1 border-b px-5 last:border-b-0"
        >
          <div className="grid gap-2">
            <div className="h-3 w-32 rounded bg-surface-3" />
            <div className="h-3 w-56 rounded bg-surface-3" />
          </div>
          <div className="h-5 w-16 rounded bg-surface-3" />
          <div className="h-3 w-8 rounded bg-surface-3" />
          <div className="h-5 w-40 rounded bg-surface-3" />
          <div className="h-3 w-16 rounded bg-surface-3" />
        </div>
      ))}
    </div>
  </div>
);

const RoleSectionHeader = ({
  title,
  count,
}: {
  title: string;
  count: number;
}) => (
  <div className="flex items-center gap-2 border-border-1 border-b bg-surface-2 px-5 py-2.5 text-or font-semibold tracking-[0.08em] text-text-3 uppercase">
    <span>{title}</span>
    <span className="text-or tracking-normal text-text-4 tabular-nums">
      {count}
    </span>
  </div>
);

const RoleTableRow = ({
  role,
  workspaceSlug,
  selected,
  permissionCatalog,
}: {
  role: RoleRow;
  workspaceSlug: string;
  selected: boolean;
  permissionCatalog: readonly { key: string }[];
}) => {
  const t = useTranslation();
  return (
    <Link
      aria-current={selected ? "page" : undefined}
      to="/$workspaceSlug/settings/roles/{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}"
      params={{
        workspaceSlug,
        drawerSegment: role.id,
        drawerDetailSegment: undefined,
        drawerTabSegment: undefined,
      }}
      search={(current) => current}
      className={cn(
        "relative grid min-h-[64px] border-border-1 border-b px-5 py-3 text-xs transition-colors last:border-b-0 hover:bg-hover md:grid-cols-[minmax(18rem,2fr)_9rem_9rem_minmax(14rem,1fr)_9rem] md:items-center md:gap-4",
        selected &&
          "bg-surface-2 before:absolute before:inset-y-0 before:left-0 before:w-0.5 before:bg-brand before:content-['']",
      )}
    >
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="truncate font-medium text-foreground">
            {role.name}
          </span>
          <ChevronRightIcon className="hidden size-3 text-text-4 md:block" />
        </div>
        <div className="truncate text-xxs text-text-3">
          {role.description || t("roles.table.noDescription")}
        </div>
      </div>
      <div className="mt-3 md:mt-0">
        <RoleTypeBadge isSystem={role.isSystem} />
      </div>
      <div className="mt-2 inline-flex items-center gap-1.5 text-xs text-foreground tabular-nums md:mt-0">
        <UsersIcon className="size-3.5 text-text-3" aria-hidden="true" />
        {role.assignedMemberCount}
      </div>
      <div className="mt-2 min-w-0 md:mt-0">
        <RolePermissionSummary
          role={role}
          permissionCatalog={permissionCatalog}
        />
      </div>
      <div className="mt-2 text-xxs text-text-2 md:mt-0">
        {role.isSystem ? (
          <Badge variant="secondary" className="h-5 rounded px-2 text-or">
            {t("roles.drawer.builtIn")}
          </Badge>
        ) : (
          formatShortDate(role.updatedAt)
        )}
      </div>
    </Link>
  );
};

const RolePermissionSummary = ({
  role,
  permissionCatalog,
}: {
  role: RoleRow;
  permissionCatalog: readonly { key: string }[];
}) => {
  const t = useTranslation();
  const total = getPermissionCountDenominator(permissionCatalog, role.scope);
  const categories = [
    ...new Set(role.permissions.map((permission) => permission.category)),
  ]
    .slice(0, 3)
    .map((category) => categoryLabel(category, t));

  return (
    <div className="flex min-w-0 items-center gap-1.5 overflow-hidden">
      {categories.map((category) => (
        <span
          key={category}
          className="inline-flex h-[22px] shrink-0 items-center rounded border border-border-1 bg-surface-2 px-2 text-xxs font-medium text-text-2"
        >
          {category}
        </span>
      ))}
      <span className="shrink-0 text-xxs text-text-3">
        {t("roles.table.permissionCount", {
          enabled: role.permissions.length,
          total,
        })}
      </span>
    </div>
  );
};

const categoryLabel = (category: string, t: Translate): string => {
  if (category === "workspace")
    return t("roles.permissions.category.workspace");
  if (category === "members") return t("roles.permissions.category.members");
  if (category === "roles") return t("roles.permissions.category.roles");
  if (category === "events") return t("roles.permissions.category.events");
  if (category === "guestlists")
    return t("roles.permissions.category.guestlists");
  if (category === "items") return t("roles.permissions.category.items");
  if (category === "attendees")
    return t("roles.permissions.category.attendees");
  if (category === "activity") return t("roles.permissions.category.activity");
  return category;
};

const formatShortDate = (value: string | Date): string =>
  new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "2-digit",
  }).format(new Date(value));
