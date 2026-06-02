import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { RotateCcwIcon } from "lucide-react";
import type { ReactNode } from "react";
import type { useRoleDetail } from "@/modules/workspaces/roles/api/use-role-detail";
import { formatDate } from "@/modules/workspaces/roles/lib/role-detail-formatting";
import { RoleScopeBadge, RoleTypeBadge } from "../role-badges";

type RoleOverviewRole = NonNullable<ReturnType<typeof useRoleDetail>["role"]>;

export const RoleOverviewDetails = ({
  role,
  canRestore,
  onRestore,
}: {
  role: RoleOverviewRole;
  canRestore: boolean;
  onRestore: () => void;
}) => {
  const t = useTranslation();

  return (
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
            {role.isDeleted && canRestore ? (
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={onRestore}
              >
                <RotateCcwIcon data-icon="inline-start" aria-hidden="true" />
                {t("roles.drawer.restore")}
              </Button>
            ) : null}
          </div>
        </DetailRow>
      </dl>
    </section>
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
