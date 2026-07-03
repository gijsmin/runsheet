import { useTranslation } from "@runsheet/i18n";
import { ConfirmDialog } from "@runsheet/ui/components/feedback/confirm-dialog";
import { useId } from "react";
import { UrlSlugPreview } from "@/components/data-display/url-slug-preview";
import { Form } from "@/components/form/form";
import { EventBasicsSection } from "@/modules/events/components/event-basics-section";
import { EventDescriptionSettingsRow } from "@/modules/events/components/event-general-settings/event-identity-field-rows/description-settings-row";
import { EventImageSettingsRow } from "@/modules/events/components/event-general-settings/event-identity-field-rows/image-settings-row";
import { EventSlugSettingsRow } from "@/modules/events/components/event-general-settings/event-identity-field-rows/slug-settings-row";
import { EventTextSettingsRow } from "@/modules/events/components/event-general-settings/event-identity-field-rows/text-settings-row";
import { EventTimezoneSettingsRow } from "@/modules/events/components/event-general-settings/event-identity-field-rows/timezone-settings-row";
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

      <ConfirmDialog
        open={pendingSlugDecision !== null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) cancelSlugChange();
        }}
        title={t("events.settings.general.identity.slug.confirmDialog.title")}
        description={t(
          "events.settings.general.identity.slug.confirmDialog.body",
        )}
        cancelLabel={t(
          "events.settings.general.identity.slug.confirmDialog.cancel",
        )}
        confirmLabel={t(
          "events.settings.general.identity.slug.confirmDialog.confirm",
        )}
        confirming={savingField === "slug"}
        onConfirm={confirmSlugChange}
      >
        <UrlSlugPreview
          prefix="/events/"
          currentLabel={t(
            "events.settings.general.identity.slug.confirmDialog.currentUrl",
          )}
          currentSlug={event.slug}
          newLabel={t(
            "events.settings.general.identity.slug.confirmDialog.newUrl",
          )}
          newSlug={pendingSlugDecision?.value ?? ""}
        />
      </ConfirmDialog>
    </Form>
  );
};
