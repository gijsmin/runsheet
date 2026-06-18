import { useTranslation } from "@runsheet/i18n";
import { EventDangerZoneSection } from "@/modules/events/components/event-danger-zone-section";
import { EventDatesSettingsSection } from "@/modules/events/components/event-dates-settings-section";
import { EventBasicsSettingsForm } from "@/modules/events/components/event-general-settings/event-basics-settings-form";
import type { ActiveEvent } from "@/modules/events/context/event-context";
import type { useEventSettingsForm } from "@/modules/events/hooks/use-event-settings-form";

type EventGeneralSettingsViewProps = {
  event: ActiveEvent;
  workspaceSlug: string;
  isArchived: boolean;
  canEdit: boolean;
  formState: ReturnType<typeof useEventSettingsForm>;
};

/**
 * Settings → General view (v2 card layout). Renders the Event basics card
 * (with an inline archived notice), the dates editor, and the danger zone from
 * resolved props. The v1 read-only Status block is gone — current status lives
 * on the `0024` shell header. The matching container `EventGeneralSettingsPage`
 * owns the active event context, the autosave form hook, and navigation.
 */
export const EventGeneralSettingsView = ({
  event,
  workspaceSlug,
  isArchived,
  canEdit,
  formState,
}: EventGeneralSettingsViewProps) => {
  const t = useTranslation();
  const disabled = !canEdit;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col py-6 md:px-10">
      <header className="mb-6 flex flex-col gap-1.5 md:mb-9">
        <h1 className="font-semibold text-foreground text-lg leading-tight tracking-tight md:text-2xl">
          {t("events.settings.general.title")}
        </h1>
        <p className="max-w-150 text-text-3 text-xs">
          {t("events.settings.general.subtitle", { name: event.name })}
        </p>
      </header>

      <div className="flex flex-col gap-12">
        <EventBasicsSettingsForm
          disabled={disabled}
          isArchived={isArchived}
          event={event}
          formState={formState}
        />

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
