import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@runsheet/ui/components/ui/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@runsheet/ui/components/ui/input-group";
import type { ReactNode } from "react";
import {
  type Control,
  Controller,
  type FieldPath,
  type FieldValues,
} from "react-hook-form";
import { composeDescribedBy } from "@/lib/aria";

type Props<TValues extends FieldValues> = {
  control: Control<TValues>;
  name: FieldPath<TValues>;
  id: string;
  label: string;
  icon: ReactNode;
  type: "email" | "password" | "text";
  autoComplete: string;
  placeholder: string;
  description?: ReactNode | undefined;
  labelEnd?: ReactNode | undefined;
  readOnly?: boolean | undefined;
};

/** Auth-form field wrapper for icon input groups with accessible errors. */
export const AuthInputField = <TValues extends FieldValues>({
  control,
  name,
  id,
  label,
  icon,
  type,
  autoComplete,
  placeholder,
  description,
  labelEnd,
  readOnly = false,
}: Props<TValues>) => (
  <Controller
    name={name}
    control={control}
    render={({ field, fieldState }) => {
      const descriptionId = description ? `${id}-description` : undefined;
      const errorId = fieldState.invalid ? `${id}-error` : undefined;
      const describedBy = composeDescribedBy([descriptionId, errorId]);

      return (
        <Field data-invalid={fieldState.invalid}>
          {labelEnd ? (
            <div className="flex items-center justify-between">
              <FieldLabel
                htmlFor={id}
                className="text-xs font-medium text-text-2"
              >
                {label}
              </FieldLabel>
              {labelEnd}
            </div>
          ) : (
            <FieldLabel
              htmlFor={id}
              className="text-xs font-medium text-text-2"
            >
              {label}
            </FieldLabel>
          )}
          <InputGroup>
            <InputGroupAddon>{icon}</InputGroupAddon>
            <InputGroupInput
              {...field}
              id={id}
              type={type}
              autoComplete={autoComplete}
              placeholder={placeholder}
              readOnly={readOnly}
              aria-invalid={fieldState.invalid}
              aria-describedby={describedBy}
            />
          </InputGroup>
          {description && (
            <FieldDescription id={descriptionId}>
              {description}
            </FieldDescription>
          )}
          <FieldError id={errorId} errors={[fieldState.error]} />
        </Field>
      );
    }}
  />
);
