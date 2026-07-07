import { useTranslation } from "@runsheet/i18n";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@runsheet/ui/components/ui/combobox";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@runsheet/ui/components/ui/field";
import { InputGroupAddon } from "@runsheet/ui/components/ui/input-group";
import { ClockIcon } from "lucide-react";
import { useId } from "react";
import type { UseFormReturn } from "react-hook-form";
import { Controller } from "react-hook-form";
import { composeDescribedBy } from "@/lib/aria";
import type { ProfileFormValues } from "@/modules/account/hooks/use-profile-form";
import { getTimezoneOptions } from "@/modules/account/lib/timezone-options";

type TimezoneFieldProps = {
  form: UseFormReturn<ProfileFormValues>;
};

/**
 * Searchable timezone picker. Populated from
 * `Intl.supportedValuesOf("timeZone")` with a small fallback for older
 * runtimes. Selection writes through to the RHF field; clearing writes "".
 */
export const TimezoneField = ({ form }: TimezoneFieldProps) => {
  const t = useTranslation();
  const inputId = useId();
  const errorId = `${inputId}-error`;
  const helpId = `${inputId}-help`;
  const options = getTimezoneOptions();

  return (
    <Controller
      control={form.control}
      name="timezone"
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={inputId}>
            {t("account.profile.timezone.label")}
          </FieldLabel>
          <Combobox
            items={options as readonly string[]}
            value={field.value || null}
            onValueChange={(next) => {
              // Skip the mount-time no-op write the Base UI Combobox emits, which
              // would otherwise mark a pristine profile form dirty.
              const value = typeof next === "string" ? next : "";
              if (value !== field.value) field.onChange(value);
            }}
          >
            <ComboboxInput
              id={inputId}
              size="sm"
              showClear
              placeholder={t("account.profile.timezone.placeholder")}
              aria-invalid={fieldState.invalid}
              aria-describedby={composeDescribedBy([
                helpId,
                fieldState.error?.message ? errorId : null,
              ])}
            >
              <InputGroupAddon align="inline-start">
                <ClockIcon aria-hidden="true" className="text-text-3" />
              </InputGroupAddon>
            </ComboboxInput>
            <ComboboxContent>
              <ComboboxEmpty>
                {t("account.profile.timezone.empty")}
              </ComboboxEmpty>
              <ComboboxList>
                {(option: string) => (
                  <ComboboxItem key={option} value={option}>
                    {option}
                  </ComboboxItem>
                )}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
          <FieldDescription id={helpId}>
            {t("account.profile.timezone.helper")}
          </FieldDescription>
          {fieldState.error?.message ? (
            <FieldError id={errorId}>{fieldState.error.message}</FieldError>
          ) : null}
        </Field>
      )}
    />
  );
};
