import { useTranslation } from "@runsheet/i18n";
import { Controller, type UseFormReturn } from "react-hook-form";
import { CustomFieldOptionsEditor } from "@/modules/guestlists/components/custom-field-options-editor";
import type { FieldDraft } from "@/modules/guestlists/lib/custom-field-form";
import { DrawerSection } from "./drawer-section";

type CustomFieldOptionsSectionProps = {
  form: UseFormReturn<FieldDraft>;
  disabled: boolean;
};

/** Renders select-option editing for option-backed custom fields. */
export const CustomFieldOptionsSection = ({
  form,
  disabled,
}: CustomFieldOptionsSectionProps) => {
  const t = useTranslation();
  return (
    <DrawerSection title={t("guestlists.drawer.optionsTitle")}>
      <Controller
        control={form.control}
        name="options"
        render={({ field, fieldState }) => (
          <CustomFieldOptionsEditor
            options={field.value}
            disabled={disabled}
            error={fieldState.error?.message}
            onChange={field.onChange}
          />
        )}
      />
    </DrawerSection>
  );
};
