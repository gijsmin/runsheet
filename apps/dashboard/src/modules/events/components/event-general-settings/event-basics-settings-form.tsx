import { useTranslation } from "@runsheet/i18n";
import { useId } from "react";
import { Form } from "@/components/form/form";
import { EventBasicsSection } from "@/modules/events/components/event-basics-section";
import { EventDescriptionSettingsRow } from "@/modules/events/components/event-general-settings/event-identity-field-rows/description-settings-row";
import { EventImageSettingsRow } from "@/modules/events/components/event-general-settings/event-identity-field-rows/image-settings-row";
import { EventSlugSettingsRow } from "@/modules/events/components/event-general-settings/event-identity-field-rows/slug-settings-row";
import { EventTextSettingsRow } from "@/modules/events/components/event-general-settings/event-identity-field-rows/text-settings-row";
import { EventTimezoneSettingsRow } from "@/modules/events/components/event-general-settings/event-identity-field-rows/timezone-settings-row";
import { EventSlugChangeConfirmDialog } from "@/modules/events/components/event-slug-change-confirm-dialog";
import type { ActiveEvent } from "@/modules/events/context/event-context";
import type { useEventSettingsForm } from "@/modules/events/hooks/use-event-settings-form";

/**
 * Settings → General "Event basics" form. Owns the per-field autosave commit
 * semantics (via `useEventSettingsForm`) and the slug-change dialog, and renders
 * the presentational `EventBasicsSection` card with the basics field rows.
 */
export const EventBasicsSettingsForm = ({
  disabled,
  isArchived,
  event,
  formState,
}: {
  disabled: boolean;
  isArchived: boolean;
  event: ActiveEvent;
  formState: ReturnType<typeof useEventSettingsForm>;
}) => {
  const t = useTranslation();
  const {
    cancelSlugChange,
    confirmSlugChange,
    form,
    pendingSlugDecision,
    savingField,
  } = formState;

  const headingId = useId();
  const nameId = useId();
  const slugId = useId();
  const timezoneId = useId();
  const descriptionId = useId();
  const locationId = useId();

  return (
    <Form form={form} onSubmit={async () => undefined} className="contents">
      <EventBasicsSection
        headingId={headingId}
        title={t("events.settings.general.identity.title")}
        archived={isArchived}
      >
        <EventImageSettingsRow
          disabled={disabled}
          eventId={event.id}
          eventName={event.name}
          imageUrl={event.image?.url}
        />
        <EventTextSettingsRow
          controlClassName="md:max-w-55"
          disabled={disabled}
          field="name"
          formState={formState}
          id={nameId}
        />
        <EventSlugSettingsRow
          disabled={disabled}
          formState={formState}
          id={slugId}
        />
        <EventTimezoneSettingsRow
          disabled={disabled}
          formState={formState}
          id={timezoneId}
        />
        <EventTextSettingsRow
          disabled={disabled}
          field="location"
          formState={formState}
          id={locationId}
          placeholderKey="events.settings.general.identity.location.placeholder"
        />
        <EventDescriptionSettingsRow
          disabled={disabled}
          formState={formState}
          id={descriptionId}
        />
      </EventBasicsSection>

      <EventSlugChangeConfirmDialog
        open={pendingSlugDecision !== null}
        oldSlug={event.slug}
        newSlug={pendingSlugDecision?.value ?? ""}
        isSubmitting={savingField === "slug"}
        onCancel={cancelSlugChange}
        onConfirm={confirmSlugChange}
      />
    </Form>
  );
};
