import { useTranslation } from "@runsheet/i18n";
import {
  SettingsInlineStatus,
  SettingsPanel,
  SettingsPanelGroup,
  SettingsPanelHeader,
  SettingsPanelRow,
  SettingsPanelRowContent,
  SettingsPanelRowControl,
  SettingsPanelRowDescription,
  SettingsPanelRowLabel,
  SettingsPanelTitle,
} from "@runsheet/ui/components/layout/settings-panel";
import { Field, FieldError } from "@runsheet/ui/components/ui/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@runsheet/ui/components/ui/input-group";
import { Textarea } from "@runsheet/ui/components/ui/textarea";
import { type KeyboardEvent, useCallback, useId } from "react";
import { Controller } from "react-hook-form";
import { Form } from "@/components/form/form";
import { EventImageControl } from "@/modules/events/components/event-image-control";
import { EventSlugChangeConfirmDialog } from "@/modules/events/components/event-slug-change-confirm-dialog";
import { EventTimezoneSelect } from "@/modules/events/components/event-timezone-field";
import type { ActiveEvent } from "@/modules/events/context/event-context";
import type { useEventSettingsForm } from "@/modules/events/hooks/use-event-settings-form";
import {
  type EventSettingsField,
  type EventSettingsSaveStatus,
  getEventSettingsSaveStatus,
} from "@/modules/events/lib/event-settings-autosave";

export const EventIdentitySettingsPanel = ({
  disabled,
  event,
  formState,
}: {
  disabled: boolean;
  event: ActiveEvent;
  formState: ReturnType<typeof useEventSettingsForm>;
}) => {
  const t = useTranslation();
  const {
    cancelSlugChange,
    clearFieldFeedback,
    commitField,
    confirmSlugChange,
    form,
    pendingSlugDecision,
    resetField,
    savedField,
    savingField,
  } = formState;

  const nameId = useId();
  const slugId = useId();
  const timezoneId = useId();
  const descriptionId = useId();
  const locationId = useId();

  const handleKeyDown = useCallback(
    (field: EventSettingsField) =>
      (keyEvent: KeyboardEvent<HTMLInputElement>) => {
        if (keyEvent.key === "Enter") {
          keyEvent.preventDefault();
          void commitField(field);
        } else if (keyEvent.key === "Escape") {
          keyEvent.preventDefault();
          resetField(field);
        }
      },
    [commitField, resetField],
  );

  const renderSaveStatus = (value: EventSettingsSaveStatus) => {
    if (!value) return null;
    return (
      <SettingsInlineStatus status={value}>
        {value !== "saving" && t("events.settings.general.saved")}
      </SettingsInlineStatus>
    );
  };

  const statusFor = (field: EventSettingsField): EventSettingsSaveStatus =>
    getEventSettingsSaveStatus({ field, savedField, savingField });

  return (
    <Form form={form} onSubmit={async () => undefined} className="contents">
      <SettingsPanel aria-labelledby="event-general-heading">
        <SettingsPanelHeader>
          <SettingsPanelTitle id="event-general-heading">
            {t("events.settings.general.identity.title")}
          </SettingsPanelTitle>
        </SettingsPanelHeader>

        <SettingsPanelGroup>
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
                eventId={event.id}
                eventName={event.name}
                imageUrl={event.image?.url}
                readOnly={disabled}
              />
            </SettingsPanelRowControl>
          </SettingsPanelRow>

          <SettingsPanelRow>
            <SettingsPanelRowContent>
              <SettingsPanelRowLabel htmlFor={nameId}>
                {t("events.settings.general.identity.name.label")}
              </SettingsPanelRowLabel>
              <SettingsPanelRowDescription>
                {t("events.settings.general.identity.name.helper")}
              </SettingsPanelRowDescription>
            </SettingsPanelRowContent>
            <SettingsPanelRowControl
              controlClassName="md:max-w-55"
              status={renderSaveStatus(statusFor("name"))}
            >
              <Controller
                control={form.control}
                name="name"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <InputGroup size="sm" className="border-border bg-surface">
                      <InputGroupInput
                        {...field}
                        id={nameId}
                        aria-invalid={fieldState.invalid}
                        readOnly={disabled || savingField === "name"}
                        onBlur={() => {
                          field.onBlur();
                          void commitField("name");
                        }}
                        onChange={(changeEvent) => {
                          field.onChange(changeEvent);
                          clearFieldFeedback("name");
                        }}
                        onKeyDown={handleKeyDown("name")}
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

          <SettingsPanelRow>
            <SettingsPanelRowContent>
              <SettingsPanelRowLabel htmlFor={slugId}>
                {t("events.settings.general.identity.slug.label")}
              </SettingsPanelRowLabel>
              <SettingsPanelRowDescription>
                {t("events.settings.general.identity.slug.helper")}
              </SettingsPanelRowDescription>
            </SettingsPanelRowContent>
            <SettingsPanelRowControl
              status={renderSaveStatus(statusFor("slug"))}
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
                        id={slugId}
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
                        onKeyDown={handleKeyDown("slug")}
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

          <SettingsPanelRow>
            <SettingsPanelRowContent>
              <SettingsPanelRowLabel htmlFor={timezoneId}>
                {t("events.settings.general.identity.timezone.label")}
              </SettingsPanelRowLabel>
              <SettingsPanelRowDescription>
                {t("events.settings.general.identity.timezone.helper")}
              </SettingsPanelRowDescription>
            </SettingsPanelRowContent>
            <SettingsPanelRowControl
              controlClassName="md:max-w-55"
              status={renderSaveStatus(statusFor("timezone"))}
            >
              <Controller
                control={form.control}
                name="timezone"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <EventTimezoneSelect
                      id={timezoneId}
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

          <SettingsPanelRow>
            <SettingsPanelRowContent>
              <SettingsPanelRowLabel htmlFor={locationId}>
                {t("events.settings.general.identity.location.label")}
              </SettingsPanelRowLabel>
              <SettingsPanelRowDescription>
                {t("events.settings.general.identity.location.helper")}
              </SettingsPanelRowDescription>
            </SettingsPanelRowContent>
            <SettingsPanelRowControl
              status={renderSaveStatus(statusFor("location"))}
            >
              <Controller
                control={form.control}
                name="location"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <InputGroup size="sm" className="border-border bg-surface">
                      <InputGroupInput
                        {...field}
                        id={locationId}
                        aria-invalid={fieldState.invalid}
                        placeholder={t(
                          "events.settings.general.identity.location.placeholder",
                        )}
                        readOnly={disabled || savingField === "location"}
                        onBlur={() => {
                          field.onBlur();
                          void commitField("location");
                        }}
                        onChange={(changeEvent) => {
                          field.onChange(changeEvent);
                          clearFieldFeedback("location");
                        }}
                        onKeyDown={handleKeyDown("location")}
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

          <SettingsPanelRow>
            <SettingsPanelRowContent>
              <SettingsPanelRowLabel htmlFor={descriptionId}>
                {t("events.settings.general.identity.description.label")}
              </SettingsPanelRowLabel>
              <SettingsPanelRowDescription>
                {t("events.settings.general.identity.description.helper")}
              </SettingsPanelRowDescription>
            </SettingsPanelRowContent>
            <SettingsPanelRowControl
              status={renderSaveStatus(statusFor("description"))}
            >
              <Controller
                control={form.control}
                name="description"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <Textarea
                      {...field}
                      id={descriptionId}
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
        </SettingsPanelGroup>

        <EventSlugChangeConfirmDialog
          open={pendingSlugDecision !== null}
          oldSlug={event.slug}
          newSlug={pendingSlugDecision?.value ?? ""}
          isSubmitting={savingField === "slug"}
          onCancel={cancelSlugChange}
          onConfirm={confirmSlugChange}
        />
      </SettingsPanel>
    </Form>
  );
};
