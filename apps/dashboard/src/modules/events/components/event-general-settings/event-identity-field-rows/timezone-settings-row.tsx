import { useTranslation } from "@runsheet/i18n";
import {
  SettingsPanelRow,
  SettingsPanelRowControl,
} from "@runsheet/ui/components/layout/settings-panel";
import { Field, FieldError } from "@runsheet/ui/components/ui/field";
import { Controller } from "react-hook-form";
import { EventTimezoneSelect } from "@/modules/events/components/event-timezone-field";
import {
  EventIdentityRowText,
  renderSaveStatus,
  statusFor,
} from "./row-chrome";
import type { EventIdentityFormState } from "./types";

export const EventTimezoneSettingsRow = ({
  disabled,
  formState,
  id,
}: {
  disabled: boolean;
  formState: EventIdentityFormState;
  id: string;
}) => {
  const t = useTranslation();
  const { clearFieldFeedback, commitField, form, savingField } = formState;
  return (
    <SettingsPanelRow>
      <EventIdentityRowText field="timezone" htmlFor={id} />
      <SettingsPanelRowControl
        controlClassName="md:max-w-55"
        status={renderSaveStatus(t, statusFor(formState, "timezone"))}
      >
        <Controller
          control={form.control}
          name="timezone"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <EventTimezoneSelect
                id={id}
                value={field.value}
                disabled={disabled || savingField === "timezone"}
                ariaInvalid={fieldState.invalid}
                onValueChange={(next) => {
                  field.onChange(next);
                  clearFieldFeedback("timezone");
                  void commitField("timezone");
                }}
              />
              {fieldState.invalid ? (
                <FieldError errors={[fieldState.error]} />
              ) : null}
            </Field>
          )}
        />
      </SettingsPanelRowControl>
    </SettingsPanelRow>
  );
};
