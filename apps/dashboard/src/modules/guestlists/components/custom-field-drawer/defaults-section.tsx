import { useTranslation } from "@runsheet/i18n";
import { Controller, type UseFormReturn } from "react-hook-form";
import {
  defaultValuePlaceholder,
  type FieldDraft,
} from "@/modules/guestlists/lib/custom-field-form";
import type {
  FieldType,
  OptionDraft,
} from "@/modules/guestlists/lib/guestlist-form";
import { DefaultValueEditor } from "./default-value-editor";
import { DrawerSection } from "./drawer-section";

type CustomFieldDefaultsSectionProps = {
  form: UseFormReturn<FieldDraft>;
  draftType: FieldType;
  draftOptions: readonly OptionDraft[];
  disabled: boolean;
};

/** Renders the default-value editor for the active custom field type. */
export const CustomFieldDefaultsSection = ({
  form,
  draftType,
  draftOptions,
  disabled,
}: CustomFieldDefaultsSectionProps) => {
  const t = useTranslation();
  return (
    <DrawerSection title={t("guestlists.drawer.defaultsTitle")}>
      <Controller
        control={form.control}
        name="defaultValue"
        render={({ field, fieldState }) => (
          <DefaultValueEditor
            type={draftType}
            options={draftOptions}
            value={field.value}
            disabled={disabled}
            invalid={fieldState.invalid}
            placeholder={defaultValuePlaceholder(draftType, t)}
            helpText={t("guestlists.drawer.defaultValueHelp")}
            noneLabel={t("guestlists.drawer.defaultValueNone")}
            onChange={field.onChange}
            error={fieldState.error?.message}
          />
        )}
      />
    </DrawerSection>
  );
};
