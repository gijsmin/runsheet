import { useTranslation } from "@runsheet/i18n";
import {
  Field,
  FieldError,
  FieldLabel,
} from "@runsheet/ui/components/ui/field";
import { Input } from "@runsheet/ui/components/ui/input";
import { useId } from "react";
import type { UseFormReturn } from "react-hook-form";
import { Controller } from "react-hook-form";
import type { ProfileFormValues } from "@/modules/account/hooks/use-profile-form";

type NameFieldsProps = {
  form: UseFormReturn<ProfileFormValues>;
};

/** Two-column on desktop, stacked on mobile. Pure RHF Controllers. */
export const NameFields = ({ form }: NameFieldsProps) => {
  const t = useTranslation();
  const firstNameId = useId();
  const lastNameId = useId();
  const firstNameErrorId = `${firstNameId}-error`;
  const lastNameErrorId = `${lastNameId}-error`;

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <Controller
        control={form.control}
        name="firstName"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={firstNameId}>
              {t("account.profile.firstName.label")}
            </FieldLabel>
            <Input
              {...field}
              id={firstNameId}
              size="sm"
              autoComplete="given-name"
              aria-invalid={fieldState.invalid}
              aria-describedby={
                fieldState.error?.message ? firstNameErrorId : undefined
              }
            />
            {fieldState.error?.message ? (
              <FieldError id={firstNameErrorId}>
                {fieldState.error.message}
              </FieldError>
            ) : null}
          </Field>
        )}
      />

      <Controller
        control={form.control}
        name="lastName"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={lastNameId}>
              {t("account.profile.lastName.label")}
            </FieldLabel>
            <Input
              {...field}
              id={lastNameId}
              size="sm"
              autoComplete="family-name"
              aria-invalid={fieldState.invalid}
              aria-describedby={
                fieldState.error?.message ? lastNameErrorId : undefined
              }
            />
            {fieldState.error?.message ? (
              <FieldError id={lastNameErrorId}>
                {fieldState.error.message}
              </FieldError>
            ) : null}
          </Field>
        )}
      />
    </div>
  );
};
