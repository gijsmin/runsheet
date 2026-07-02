import { useTranslation } from "@runsheet/i18n";
import {
  SettingsPanelRow,
  SettingsPanelRowControl,
} from "@runsheet/ui/components/layout/settings-panel";
import { Field, FieldError } from "@runsheet/ui/components/ui/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@runsheet/ui/components/ui/input-group";
import { Controller } from "react-hook-form";
import {
  EventIdentityRowText,
  handleInputKeyDown,
  renderSaveStatus,
  statusFor,
} from "./row-chrome";
import type { EventIdentityFormState } from "./types";

export const EventSlugSettingsRow = ({
  disabled,
  formState,
  id,
}: {
  disabled: boolean;
  formState: EventIdentityFormState;
  id: string;
}) => {
  const t = useTranslation();
  const { clearFieldFeedback, commitField, form, resetField, savingField } =
    formState;
  return (
    <SettingsPanelRow>
      <EventIdentityRowText field="slug" htmlFor={id} />
      <SettingsPanelRowControl
        status={renderSaveStatus(t, statusFor(formState, "slug"))}
      >
        <Controller
          control={form.control}
          name="slug"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <InputGroup size="sm" className="border-border bg-surface">
                <InputGroupAddon
                  aria-hidden="true"
                  className="border-border-1 border-r bg-surface py-0 pr-2 pl-2.5 font-normal text-text-3 text-xs"
                >
                  {t("events.settings.general.identity.slug.host")}
                </InputGroupAddon>
                <InputGroupInput
                  {...field}
                  id={id}
                  autoComplete="off"
                  aria-invalid={fieldState.invalid}
                  className="pl-2 font-normal"
                  readOnly={disabled || savingField === "slug"}
                  onBlur={() => {
                    field.onBlur();
                    void commitField("slug");
                  }}
                  onChange={(changeEvent) => {
                    field.onChange(changeEvent);
                    clearFieldFeedback("slug");
                  }}
                  onKeyDown={handleInputKeyDown({
                    commitField,
                    field: "slug",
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
