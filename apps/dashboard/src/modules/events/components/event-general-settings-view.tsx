import { useTranslation } from "@runsheet/i18n";
import { EventDangerZoneSection } from "@/modules/events/components/event-danger-zone-section";
import { EventDatesSettingsSection } from "@/modules/events/components/event-dates-settings-section";
import { EventIdentitySettingsPanel } from "@/modules/events/components/event-general-settings/event-identity-settings-panel";
import { EventStatusSection } from "@/modules/events/components/event-general-settings/event-status-section";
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

      {isArchived ? (
        <p className="mb-6 rounded-lg border border-border-1 bg-surface-2 px-3 py-2.5 text-text-2 text-xs">
          {t("events.settings.general.status.archivedNotice")}
        </p>
      ) : null}

      <div className="flex flex-col gap-12">
        <EventIdentitySettingsPanel
          disabled={disabled}
          event={event}
          formState={formState}
        />

        <EventStatusSection event={event} />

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
