import { useTranslation } from "@runsheet/i18n";
import { Input } from "@runsheet/ui/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@runsheet/ui/components/ui/select";
import { Textarea } from "@runsheet/ui/components/ui/textarea";
import type { SetStateAction } from "react";
import { PermissionDraftEditor } from "@/modules/workspaces/roles/components/permission-draft-editor";
import { RoleScopeBadge } from "@/modules/workspaces/roles/components/role-badges";
import type { RoleScopeValue } from "@/modules/workspaces/roles/lib/scope-aware-key-filter";

type PermissionDraftEditorPermission = {
  key: string;
  label: string;
  description: string;
  category: string;
};

export const RoleCreateFormFields = ({
  description,
  isDuplicate,
  name,
  permissionKeys,
  permissions,
  scope,
  onDescriptionChange,
  onNameChange,
  onPermissionKeysChange,
  onScopeChange,
}: {
  description: string;
  isDuplicate: boolean;
  name: string;
  permissionKeys: Set<string>;
  permissions: readonly PermissionDraftEditorPermission[];
  scope: RoleScopeValue;
  onDescriptionChange: (description: string) => void;
  onNameChange: (name: string) => void;
  onPermissionKeysChange: (next: SetStateAction<Set<string>>) => void;
  onScopeChange: (scope: RoleScopeValue) => void;
}) => {
  const t = useTranslation();
  return (
    <>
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
            onValueChange={(value) => onScopeChange(value as RoleScopeValue)}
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
              <SelectItem value="EVENT">{t("roles.scope.event")}</SelectItem>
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
          onChange={(event) => onNameChange(event.currentTarget.value)}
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
          onChange={(event) => onDescriptionChange(event.currentTarget.value)}
        />
      </div>
      <section className="grid gap-3">
        <h2 className="text-xs font-semibold tracking-[0.08em] text-text-3 uppercase">
          {t("roles.tabs.permissions")}
        </h2>
        <PermissionDraftEditor
          permissions={permissions}
          roleScope={scope}
          selectedPermissionKeys={permissionKeys}
          onSelectedPermissionKeysChange={onPermissionKeysChange}
          canEdit={true}
        />
      </section>
    </>
  );
};
