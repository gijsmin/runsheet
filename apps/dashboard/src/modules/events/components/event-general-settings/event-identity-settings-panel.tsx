import { useTranslation } from "@runsheet/i18n";
import {
  SettingsPanel,
  SettingsPanelGroup,
  SettingsPanelHeader,
  SettingsPanelTitle,
} from "@runsheet/ui/components/layout/settings-panel";
import { useId } from "react";
import { Form } from "@/components/form/form";
import {
  EventDescriptionSettingsRow,
  EventImageSettingsRow,
  EventSlugSettingsRow,
  EventTextSettingsRow,
  EventTimezoneSettingsRow,
} from "@/modules/events/components/event-general-settings/event-identity-field-rows";
import { EventSlugChangeConfirmDialog } from "@/modules/events/components/event-slug-change-confirm-dialog";
import type { ActiveEvent } from "@/modules/events/context/event-context";
import type { useEventSettingsForm } from "@/modules/events/hooks/use-event-settings-form";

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
    confirmSlugChange,
    form,
    pendingSlugDecision,
    savingField,
  } = formState;

  const nameId = useId();
  const slugId = useId();
  const timezoneId = useId();
  const descriptionId = useId();
  const locationId = useId();

  return (
    <Form form={form} onSubmit={async () => undefined} className="contents">
      <SettingsPanel aria-labelledby="event-general-heading">
        <SettingsPanelHeader>
          <SettingsPanelTitle id="event-general-heading">
            {t("events.settings.general.identity.title")}
          </SettingsPanelTitle>
        </SettingsPanelHeader>

        <SettingsPanelGroup>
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
