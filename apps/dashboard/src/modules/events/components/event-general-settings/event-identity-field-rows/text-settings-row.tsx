import { useTranslation } from "@runsheet/i18n";
import {
  SettingsPanelRow,
  SettingsPanelRowControl,
} from "@runsheet/ui/components/layout/settings-panel";
import { Field, FieldError } from "@runsheet/ui/components/ui/field";
import {
  InputGroup,
  InputGroupInput,
} from "@runsheet/ui/components/ui/input-group";
import { Controller } from "react-hook-form";
import {
  EventIdentityRowText,
  renderSaveStatus,
  statusFor,
} from "./row-chrome";
import {
  type EventIdentityFormState,
  type EventIdentityTextField,
  handleInputKeyDown,
} from "./types";

export const EventTextSettingsRow = ({
  controlClassName,
  disabled,
  field,
  formState,
  id,
  placeholderKey,
}: {
  controlClassName?: string;
  disabled: boolean;
  field: EventIdentityTextField;
  formState: EventIdentityFormState;
  id: string;
  placeholderKey?: "events.settings.general.identity.location.placeholder";
}) => {
  const t = useTranslation();
  const { clearFieldFeedback, commitField, form, resetField, savingField } =
    formState;
  return (
    <SettingsPanelRow>
      <EventIdentityRowText field={field} htmlFor={id} />
      <SettingsPanelRowControl
        controlClassName={controlClassName}
        status={renderSaveStatus(t, statusFor(formState, field))}
      >
        <Controller
          control={form.control}
          name={field}
          render={({ field: controllerField, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <InputGroup size="sm" className="border-border bg-surface">
                <InputGroupInput
                  {...controllerField}
                  id={id}
                  aria-invalid={fieldState.invalid}
                  placeholder={placeholderKey ? t(placeholderKey) : undefined}
                  readOnly={disabled || savingField === field}
                  onBlur={() => {
                    controllerField.onBlur();
                    void commitField(field);
                  }}
                  onChange={(changeEvent) => {
                    controllerField.onChange(changeEvent);
                    clearFieldFeedback(field);
                  }}
                  onKeyDown={handleInputKeyDown({
                    commitField,
                    field,
                    resetField,
                  })}
                />
              </InputGroup>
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
