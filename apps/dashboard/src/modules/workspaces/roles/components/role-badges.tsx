import { useTranslation } from "@runsheet/i18n";
import { Badge } from "@runsheet/ui/components/ui/badge";
import { cn } from "@runsheet/ui/lib/utils";

export const RoleTypeBadge = ({ isSystem }: { isSystem: boolean }) => {
  const t = useTranslation();
  return (
    <Badge
      variant="outline"
      className={cn(
        "h-6 rounded-md px-2.5 text-or font-medium",
        isSystem
          ? "border-brand/25 bg-brand-soft text-brand-soft-fg"
          : "border-border-1 bg-surface text-text-2",
      )}
    >
      {isSystem ? t("roles.type.system") : t("roles.type.custom")}
    </Badge>
  );
};

export const RoleScopeBadge = ({ scope }: { scope: "WORKSPACE" | "EVENT" }) => {
  const t = useTranslation();
  return (
    <Badge
      variant="outline"
      className="h-6 rounded-md border-border-1 bg-surface px-2.5 text-or font-medium text-text-2"
    >
      {scope === "WORKSPACE"
        ? t("roles.scope.workspace")
        : t("roles.scope.event")}
    </Badge>
  );
};
