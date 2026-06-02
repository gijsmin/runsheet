import { useTranslation } from "@runsheet/i18n";
import {
  SettingsPanelRow,
  SettingsPanelRowControl,
} from "@runsheet/ui/components/layout/settings-panel";
import { Field, FieldError } from "@runsheet/ui/components/ui/field";
import { Textarea } from "@runsheet/ui/components/ui/textarea";
import { Controller } from "react-hook-form";
import {
  EventIdentityRowText,
  renderSaveStatus,
  statusFor,
} from "./row-chrome";
import type { EventIdentityFormState } from "./types";

export const EventDescriptionSettingsRow = ({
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
      <EventIdentityRowText field="description" htmlFor={id} />
      <SettingsPanelRowControl
        status={renderSaveStatus(t, statusFor(formState, "description"))}
      >
        <Controller
          control={form.control}
          name="description"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <Textarea
                {...field}
                id={id}
                rows={3}
                aria-invalid={fieldState.invalid}
                placeholder={t(
                  "events.settings.general.identity.description.placeholder",
                )}
                readOnly={disabled || savingField === "description"}
                className="resize-y text-xs"
                onBlur={() => {
                  field.onBlur();
                  void commitField("description");
                }}
                onChange={(changeEvent) => {
                  field.onChange(changeEvent);
                  clearFieldFeedback("description");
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
