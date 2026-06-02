import { useTranslation } from "@runsheet/i18n";
import { Input } from "@runsheet/ui/components/ui/input";
import { Label } from "@runsheet/ui/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@runsheet/ui/components/ui/select";

export type InviteMemberRoleOption = {
  id: string;
  name: string;
  key?: string | null;
  permissions?: ReadonlyArray<{ key: string }> | null;
};

type InviteMemberFormFieldsProps = {
  email: string;
  selectedRoleId: string;
  visibleRoles: readonly InviteMemberRoleOption[];
  formErrorId: string | undefined;
  hasFormError: boolean;
  onEmailChange: (value: string) => void;
  onRoleChange: (value: string) => void;
};

export const InviteMemberFormFields = ({
  email,
  selectedRoleId,
  visibleRoles,
  formErrorId,
  hasFormError,
  onEmailChange,
  onRoleChange,
}: InviteMemberFormFieldsProps) => {
  const t = useTranslation();

  return (
    <>
      <div className="grid gap-2">
        <Label htmlFor="invite-email">{t("members.invite.emailLabel")}</Label>
        <Input
          id="invite-email"
          type="email"
          value={email}
          placeholder={t("members.invite.emailPlaceholder")}
          onChange={(event) => onEmailChange(event.currentTarget.value)}
          aria-invalid={hasFormError}
          aria-describedby={formErrorId}
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="invite-role">{t("members.invite.roleLabel")}</Label>
        <Select
          value={selectedRoleId}
          onValueChange={(nextValue) => {
            if (nextValue !== null) onRoleChange(nextValue);
          }}
        >
          <SelectTrigger
            id="invite-role"
            className="h-10 w-full justify-between rounded-md border-input bg-background px-3 text-sm shadow-none"
            aria-describedby={formErrorId}
          >
            <span>
              {visibleRoles.find((role) => role.id === selectedRoleId)?.name ??
                ""}
            </span>
          </SelectTrigger>
          <SelectContent align="start">
            {visibleRoles.map((role) => (
              <SelectItem key={role.id} value={role.id}>
                {role.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </>
  );
};
