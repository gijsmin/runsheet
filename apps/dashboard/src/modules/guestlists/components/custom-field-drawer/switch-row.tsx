import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
} from "@runsheet/ui/components/ui/field";
import { Switch } from "@runsheet/ui/components/ui/switch";
import { useId } from "react";

type SwitchRowProps = {
  label: string;
  description: string;
  checked: boolean;
  disabled: boolean;
  onCheckedChange: (checked: boolean) => void;
};

/** Renders a label/description pair with a trailing switch control. */
export const SwitchRow = ({
  label,
  description,
  checked,
  disabled,
  onCheckedChange,
}: SwitchRowProps) => {
  const id = useId();
  return (
    <Field orientation="horizontal" className="py-2.5">
      <FieldContent>
        <FieldLabel htmlFor={id} className="text-sm font-medium">
          {label}
        </FieldLabel>
        <FieldDescription className="text-xs">{description}</FieldDescription>
      </FieldContent>
      <Switch
        id={id}
        checked={checked}
        disabled={disabled}
        onCheckedChange={onCheckedChange}
      />
    </Field>
  );
};
