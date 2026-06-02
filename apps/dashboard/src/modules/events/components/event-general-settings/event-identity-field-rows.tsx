import { useTranslation } from "@runsheet/i18n";
import {
  SettingsInlineStatus,
  SettingsPanelRow,
  SettingsPanelRowContent,
  SettingsPanelRowControl,
  SettingsPanelRowDescription,
  SettingsPanelRowLabel,
} from "@runsheet/ui/components/layout/settings-panel";
import { Field, FieldError } from "@runsheet/ui/components/ui/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@runsheet/ui/components/ui/input-group";
import { Textarea } from "@runsheet/ui/components/ui/textarea";
import type { KeyboardEvent } from "react";
import { Controller } from "react-hook-form";
import { EventImageControl } from "@/modules/events/components/event-image-control";
import { EventTimezoneSelect } from "@/modules/events/components/event-timezone-field";
import type { useEventSettingsForm } from "@/modules/events/hooks/use-event-settings-form";
import {
  type EventSettingsField,
  type EventSettingsSaveStatus,
  getEventSettingsSaveStatus,
} from "@/modules/events/lib/event-settings-autosave";

type EventIdentityFormState = ReturnType<typeof useEventSettingsForm>;

export const EventImageSettingsRow = ({
  disabled,
  eventId,
  eventName,
  imageUrl,
}: {
  disabled: boolean;
  eventId: string;
  eventName: string;
  imageUrl: string | null | undefined;
}) => {
  const t = useTranslation();
  return (
    <SettingsPanelRow controlFirstOnMobile>
      <SettingsPanelRowContent>
        <SettingsPanelRowLabel>
          {t("events.settings.general.identity.image.label")}
        </SettingsPanelRowLabel>
        <SettingsPanelRowDescription>
          {t("events.settings.general.identity.image.helper")}
        </SettingsPanelRowDescription>
      </SettingsPanelRowContent>
      <SettingsPanelRowControl>
        <EventImageControl
          eventId={eventId}
          eventName={eventName}
          imageUrl={imageUrl}
          readOnly={disabled}
        />
      </SettingsPanelRowControl>
    </SettingsPanelRow>
  );
};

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
  field: "name" | "location";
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

const EventIdentityRowText = ({
  field,
  htmlFor,
}: {
  field: EventSettingsField;
  htmlFor: string;
}) => {
  const t = useTranslation();
  return (
    <SettingsPanelRowContent>
      <SettingsPanelRowLabel htmlFor={htmlFor}>
        {t(`events.settings.general.identity.${field}.label`)}
      </SettingsPanelRowLabel>
      <SettingsPanelRowDescription>
        {t(`events.settings.general.identity.${field}.helper`)}
      </SettingsPanelRowDescription>
    </SettingsPanelRowContent>
  );
};

const statusFor = (
  formState: EventIdentityFormState,
  field: EventSettingsField,
): EventSettingsSaveStatus =>
  getEventSettingsSaveStatus({
    field,
    savedField: formState.savedField,
    savingField: formState.savingField,
  });

const renderSaveStatus = (
  t: ReturnType<typeof useTranslation>,
  value: EventSettingsSaveStatus,
) => {
  if (!value) return null;
  return (
    <SettingsInlineStatus status={value}>
      {value !== "saving" && t("events.settings.general.saved")}
    </SettingsInlineStatus>
  );
};

const handleInputKeyDown =
  ({
    commitField,
    field,
    resetField,
  }: {
    commitField: EventIdentityFormState["commitField"];
    field: "name" | "slug" | "location";
    resetField: EventIdentityFormState["resetField"];
  }) =>
  (keyEvent: KeyboardEvent<HTMLInputElement>) => {
    if (keyEvent.key === "Enter") {
      keyEvent.preventDefault();
      void commitField(field);
    } else if (keyEvent.key === "Escape") {
      keyEvent.preventDefault();
      resetField(field);
    }
  };
