import { useTranslation } from "@runsheet/i18n";
import {
  SettingsInlineStatus,
  type SettingsInlineStatusValue,
} from "@runsheet/ui/components/layout/settings-panel";
import { EventDateRangesSection } from "@/modules/events/components/event-date-ranges-section";
import { useEventDatesAutosave } from "@/modules/events/hooks/use-event-dates-autosave";
import type { EventDateRecord } from "@/modules/events/lib/event-date-draft";

type EventDatesSettingsSectionProps = {
  eventId: string;
  eventSlug: string;
  workspaceSlug: string;
  dates: readonly EventDateRecord[];
  disabled: boolean;
};

/**
 * Settings → General dates card: the inline range-picker editor with per-row
 * autosave and a card-level "Saving…/Saved" indicator. Persistence + draft
 * state live in `useEventDatesAutosave`; this stays a thin composition layer.
 */
export const EventDatesSettingsSection = ({
  eventId,
  eventSlug,
  workspaceSlug,
  dates,
  disabled,
}: EventDatesSettingsSectionProps) => {
  const t = useTranslation();
  const {
    drafts,
    errorByRowId,
    lockedRemoveRowId,
    saveStatus,
    onUpdateRow,
    onAddPreset,
    onDuplicateRow,
    onRemoveRow,
  } = useEventDatesAutosave({
    eventId,
    eventSlug,
    workspaceSlug,
    dates,
    disabled,
  });

  const statusValue: SettingsInlineStatusValue =
    saveStatus === "saving"
      ? "saving"
      : saveStatus === "saved"
        ? "saved"
        : null;

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-sm font-medium text-foreground">
            {t("events.settings.general.dates.title")}
          </h2>
          <p className="text-xs text-text-3">
            {t("events.settings.general.dates.helper")}
          </p>
        </div>
        {statusValue ? (
          <SettingsInlineStatus status={statusValue}>
            {statusValue === "saved"
              ? t("events.settings.general.saved")
              : null}
          </SettingsInlineStatus>
        ) : null}
      </div>

      <EventDateRangesSection
        rows={drafts}
        disabled={disabled}
        serverErrorByRowId={errorByRowId}
        lockedRemoveRowId={lockedRemoveRowId}
        emptyTitle={t("events.settings.general.dates.empty")}
        onUpdateRow={onUpdateRow}
        onAddPreset={onAddPreset}
        onDuplicateRow={onDuplicateRow}
        onRemoveRow={onRemoveRow}
      />
    </section>
  );
};
