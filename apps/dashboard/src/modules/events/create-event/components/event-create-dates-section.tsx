import { useTranslation } from "@runsheet/i18n";
import { EventDateRangesSection } from "@/modules/events/components/event-date-ranges-section";
import { getChipRowDefaults } from "@/modules/events/lib/event-date-chip";
import type { EventDateDraft } from "@/modules/events/lib/event-date-draft";
import { duplicateEventDateRow } from "@/modules/events/lib/event-date-form";
import { SectionPill } from "./section-pill";

type EventCreateDatesSectionProps = {
  rows: EventDateDraft[];
  onChange: (rows: EventDateDraft[]) => void;
};

const makeId = (): string =>
  `date-${globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)}`;

/** Seeds a new quick-add row with a sensible next-day 8-hour window. */
const nextDateWindow = (): { startsAt: Date; endsAt: Date } => {
  const startsAt = new Date();
  startsAt.setMinutes(0, 0, 0);
  startsAt.setHours(startsAt.getHours() + 24);
  const endsAt = new Date(startsAt);
  endsAt.setHours(startsAt.getHours() + 8);
  return { startsAt, endsAt };
};

/**
 * Create-flow Dates section: the create-specific header + Required pill, wrapping
 * the shared `EventDateRangesSection`. State stays buffered in the page form and
 * is submitted in one `createEvent` mutation (no per-row autosave here).
 */
export const EventCreateDatesSection = ({
  rows,
  onChange,
}: EventCreateDatesSectionProps) => {
  const t = useTranslation();

  return (
    <section aria-labelledby="create-event-dates">
      <div className="mb-3 flex flex-wrap items-baseline gap-3 px-0.5">
        <span
          id="create-event-dates"
          className="inline-flex items-center gap-2 text-sm font-semibold tracking-tight text-foreground"
        >
          {t("events.create.dates.title")}
          <SectionPill variant="required">
            {t("events.create.dates.required")}
          </SectionPill>
        </span>
        <span className="text-xs text-text-3">
          {t("events.create.dates.helper")}
        </span>
      </div>

      <EventDateRangesSection
        rows={rows}
        emptyTitle={t("events.create.dates.empty.title")}
        emptyHint={t("events.create.dates.empty.hint")}
        onUpdateRow={(id, patch) =>
          onChange(
            rows.map((row) => (row.id === id ? { ...row, ...patch } : row)),
          )
        }
        onRemoveRow={(id) => onChange(rows.filter((row) => row.id !== id))}
        onDuplicateRow={(id) => {
          const source = rows.find((row) => row.id === id);
          if (!source) return;
          onChange([
            ...rows,
            { id: makeId(), ...duplicateEventDateRow(source) },
          ]);
        }}
        onAddPreset={(kind) => {
          const defaults = getChipRowDefaults(kind);
          onChange([
            ...rows,
            {
              id: makeId(),
              name: defaults.nameKey ? t(defaults.nameKey) : null,
              isShowDay: defaults.isShowDay,
              ...nextDateWindow(),
            },
          ]);
        }}
      />
    </section>
  );
};
