import { useTranslation } from "@runsheet/i18n";
import {
  SettingsInlineStatus,
  type SettingsInlineStatusValue,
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
import { cn } from "@runsheet/ui/lib/utils";
import { type KeyboardEvent, useCallback, useId } from "react";
import { Controller } from "react-hook-form";
import { Form } from "@/components/form/form";
import { EventDangerZoneSection } from "@/modules/events/components/event-danger-zone-section";
import { EventDatesSettingsSection } from "@/modules/events/components/event-dates-settings-section";
import { EventImageControl } from "@/modules/events/components/event-image-control";
import { EventSlugChangeConfirmDialog } from "@/modules/events/components/event-slug-change-confirm-dialog";
import { EventTimezoneSelect } from "@/modules/events/components/event-timezone-field";
import type { ActiveEvent } from "@/modules/events/context/event-context";
import type { useEventSettingsForm } from "@/modules/events/hooks/use-event-settings-form";
import { getEventStatusDisplay } from "@/modules/events/lib/event-display";
import type { EventSettingsField } from "@/modules/events/lib/event-settings-autosave";

type EventGeneralSettingsViewProps = {
  event: ActiveEvent;
  workspaceSlug: string;
  isArchived: boolean;
  canEdit: boolean;
  formState: ReturnType<typeof useEventSettingsForm>;
};

/**
 * Settings → General view. Renders the identity form, status section,
 * dates editor, and danger zone from resolved props. The matching
 * container `EventGeneralSettingsPage` owns the active event context,
 * the autosave form hook, navigation, and the slug-change dialog state.
 */
export const EventGeneralSettingsView = ({
  event,
  workspaceSlug,
  isArchived,
  canEdit,
  formState,
}: EventGeneralSettingsViewProps) => {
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
  const disabled = !canEdit;
  const status = getEventStatusDisplay(event);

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

  const renderSaveStatus = (value: SettingsInlineStatusValue) => {
    if (!value) return null;
    return (
      <SettingsInlineStatus status={value}>
        {value !== "saving" && t("events.settings.general.saved")}
      </SettingsInlineStatus>
    );
  };

  const statusFor = (field: EventSettingsField): SettingsInlineStatusValue =>
    savingField === field ? "saving" : savedField === field ? "saved" : null;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col py-6 md:px-10">
      <header className="mb-6 flex flex-col gap-1.5 md:mb-9">
        <h1 className="text-lg font-semibold leading-tight tracking-tight text-foreground md:text-2xl">
          {t("events.settings.general.title")}
        </h1>
        <p className="max-w-150 text-xs text-text-3">
          {t("events.settings.general.subtitle", { name: event.name })}
        </p>
      </header>

      {isArchived ? (
        <p className="mb-6 rounded-lg border border-border-1 bg-surface-2 px-3 py-2.5 text-xs text-text-2">
          {t("events.settings.general.status.archivedNotice")}
        </p>
      ) : null}

      <div className="flex flex-col gap-12">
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
                        <InputGroup
                          size="sm"
                          className="border-border bg-surface"
                        >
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
                        <InputGroup
                          size="sm"
                          className="border-border bg-surface"
                        >
                          <InputGroupAddon
                            aria-hidden="true"
                            className="border-r border-border-1 bg-surface py-0 pl-2.5 pr-2 text-xs font-normal text-text-3"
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
                        <InputGroup
                          size="sm"
                          className="border-border bg-surface"
                        >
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

        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-medium text-foreground">
            {t("events.settings.general.status.title")}
          </h2>
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border-1 bg-surface px-3 py-2.5">
            <span className="text-xs text-text-3">
              {t("events.settings.general.status.statusLabel")}
            </span>
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium",
                status.className,
              )}
            >
              <span
                aria-hidden="true"
                className={cn("size-1.5 rounded-full", status.dotClassName)}
              />
              {t(status.labelKey)}
            </span>
          </div>
        </section>

        <EventDatesSettingsSection
          eventId={event.id}
          eventSlug={event.slug}
          workspaceSlug={workspaceSlug}
          dates={event.dates}
          disabled={disabled}
        />

        <EventDangerZoneSection />
      </div>
    </div>
  );
};
