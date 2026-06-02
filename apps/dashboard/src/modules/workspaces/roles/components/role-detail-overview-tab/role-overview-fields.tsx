import { useTranslation } from "@runsheet/i18n";
import { Input } from "@runsheet/ui/components/ui/input";
import { Textarea } from "@runsheet/ui/components/ui/textarea";

export const RoleOverviewFields = ({
  name,
  description,
  roleName,
  roleDescription,
  canEdit,
  readOnlyReason,
  onNameChange,
  onDescriptionChange,
}: {
  name: string;
  description: string;
  roleName: string;
  roleDescription: string | null | undefined;
  canEdit: boolean;
  readOnlyReason: "system" | "permission" | null;
  onNameChange: (next: string) => void;
  onDescriptionChange: (next: string) => void;
}) => {
  const t = useTranslation();

  return (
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
            onChange={(event) => onNameChange(event.currentTarget.value)}
          />
        ) : (
          <div className="py-1.5 text-xs text-foreground">{roleName}</div>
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
            onChange={(event) => onDescriptionChange(event.currentTarget.value)}
          />
        ) : (
          <div className="py-1.5 text-xs leading-5 text-text-2">
            {roleDescription || t("roles.table.noDescription")}
          </div>
        )}
      </div>
      {readOnlyReason ? (
        <p className="text-xs text-text-3">
          {readOnlyReason === "system"
            ? t("roles.overview.readOnlySystem")
            : t("roles.overview.noPermission")}
        </p>
      ) : null}
    </div>
  );
};
