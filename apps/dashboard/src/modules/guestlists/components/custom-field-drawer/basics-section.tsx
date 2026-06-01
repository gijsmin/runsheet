import { useTranslation } from "@runsheet/i18n";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@runsheet/ui/components/ui/field";
import { Input } from "@runsheet/ui/components/ui/input";
import { Textarea } from "@runsheet/ui/components/ui/textarea";
import { Controller, type UseFormReturn } from "react-hook-form";
import {
  type FieldDraft,
  fieldTypeLabel,
} from "@/modules/guestlists/lib/custom-field-form";
import type { FieldType } from "@/modules/guestlists/lib/guestlist-form";
import { DrawerSection } from "./drawer-section";
import { fieldTypes } from "./field-types";

type CustomFieldBasicsSectionProps = {
  form: UseFormReturn<FieldDraft>;
  disabled: boolean;
  typeLocked: boolean;
};

/** Renders label, type, and description controls for a custom field draft. */
export const CustomFieldBasicsSection = ({
  form,
  disabled,
  typeLocked,
}: CustomFieldBasicsSectionProps) => {
  const t = useTranslation();
  return (
    <DrawerSection title={t("guestlists.drawer.basicsTitle")}>
      <Controller
        control={form.control}
        name="label"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor="custom-field-label">
              {t("guestlists.fields.label")}
              <span className="ml-1 text-destructive">*</span>
            </FieldLabel>
            <Input
              {...field}
              id="custom-field-label"
              disabled={disabled}
              aria-invalid={fieldState.invalid}
            />
            <FieldError errors={[fieldState.error]} />
          </Field>
        )}
      />

      <Controller
        control={form.control}
        name="type"
        render={({ field }) => (
          <Field>
            <FieldLabel htmlFor="custom-field-type">
              {t("guestlists.fields.type")}
            </FieldLabel>
            <select
              id="custom-field-type"
              value={field.value}
              disabled={disabled || typeLocked}
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm disabled:cursor-not-allowed disabled:bg-muted disabled:text-text-3"
              onChange={(event) => {
                const nextType = event.currentTarget.value as FieldType;
                field.onChange(nextType);
                form.setValue("defaultValue", "");
                form.setValue("options", []);
              }}
            >
              {fieldTypes.map((type) => (
                <option key={type} value={type}>
                  {fieldTypeLabel(type, t)}
                </option>
              ))}
            </select>
            {typeLocked ? (
              <FieldDescription>
                {t("guestlists.drawer.typeLockedHelp")}
              </FieldDescription>
            ) : null}
          </Field>
        )}
      />

      <Controller
        control={form.control}
        name="description"
        render={({ field }) => (
          <Field>
            <FieldLabel htmlFor="custom-field-description">
              {t("guestlists.fields.description")}
            </FieldLabel>
            <Textarea
              {...field}
              id="custom-field-description"
              rows={2}
              disabled={disabled}
              placeholder={t("guestlists.drawer.descriptionPlaceholder")}
            />
          </Field>
        )}
      />
    </DrawerSection>
  );
};
