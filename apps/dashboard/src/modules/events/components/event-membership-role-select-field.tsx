import { FieldError } from "@runsheet/ui/components/ui/field";
import { Label } from "@runsheet/ui/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@runsheet/ui/components/ui/select";
import type { EventRoleOption } from "@/modules/events/api/use-event-membership-options";

type RoleSelectFieldProps = {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  roles: readonly EventRoleOption[];
  disabled: boolean;
  invalid: boolean;
  onValueChange: (value: string) => void;
};

/** Shared role-select control for the event membership add/change dialogs. */
export const RoleSelectField = ({
  id,
  label,
  placeholder,
  value,
  roles,
  disabled,
  invalid,
  onValueChange,
}: RoleSelectFieldProps) => {
  const selectedRole = roles.find((role) => role.id === value) ?? null;
  const errorId = `${id}-error`;
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Select
        value={value || null}
        disabled={disabled || roles.length === 0}
        onValueChange={(nextValue) => {
          if (typeof nextValue === "string") onValueChange(nextValue);
        }}
      >
        <SelectTrigger
          id={id}
          className="h-9 w-full justify-between rounded-md border-input bg-surface px-3 text-sm shadow-none"
          aria-invalid={invalid}
          aria-describedby={invalid ? errorId : undefined}
        >
          <span className={selectedRole ? "" : "text-muted-foreground"}>
            {selectedRole?.name ?? placeholder}
          </span>
        </SelectTrigger>
        <SelectContent align="start">
          {roles.map((role) => (
            <SelectItem key={role.id} value={role.id}>
              {role.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {invalid ? <FieldError id={errorId}>{placeholder}</FieldError> : null}
    </div>
  );
};
