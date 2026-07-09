import { useTranslation } from "@runsheet/i18n";
import { Controller, type UseFormReturn } from "react-hook-form";
import type { FieldDraft } from "@/modules/guestlists/lib/custom-field-form";
import { DrawerSection } from "./drawer-section";
import { SwitchRow } from "./switch-row";

type CustomFieldBehaviorSectionProps = {
  form: UseFormReturn<FieldDraft>;
  disabled: boolean;
};

/** Renders behavior toggles for a custom field draft. */
export const CustomFieldBehaviorSection = ({
  form,
  disabled,
}: CustomFieldBehaviorSectionProps) => {
  const t = useTranslation();
  return (
    <DrawerSection title={t("guestlists.drawer.behaviorTitle")}>
      <div className="divide-y divide-border-1 rounded-xl border border-border bg-surface-2 px-3">
        <Controller
          control={form.control}
          name="required"
          render={({ field }) => (
            <SwitchRow
              label={t("guestlists.fields.required")}
              description={t("guestlists.drawer.requiredDescription")}
              checked={field.value}
              disabled={disabled}
              onCheckedChange={field.onChange}
            />
          )}
        />
        <Controller
          control={form.control}
          name="pinned"
          render={({ field }) => (
            <SwitchRow
              label={t("guestlists.fields.sticky")}
              description={t("guestlists.drawer.pinnedDescription")}
              checked={field.value}
              disabled={disabled}
              onCheckedChange={field.onChange}
            />
          )}
        />
        <Controller
          control={form.control}
          name="portalEditable"
          render={({ field }) => (
            <SwitchRow
              label={t("guestlists.fields.portalEditable")}
              description={t("guestlists.drawer.portalEditableDescription")}
              checked={field.value}
              disabled={disabled}
              onCheckedChange={field.onChange}
            />
          )}
        />
      </div>
    </DrawerSection>
  );
};
