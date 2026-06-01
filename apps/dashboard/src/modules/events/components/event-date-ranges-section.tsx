import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { CalendarIcon } from "lucide-react";
import {
  EVENT_DATE_CHIP_KINDS,
  EVENT_DATE_CHIP_LABEL_KEYS,
  type EventDateChipKind,
} from "@/modules/events/lib/event-date-chip";
import type { EventDateDraft } from "@/modules/events/lib/event-date-draft";
import {
  getCardBannerState,
  validateEventDateRow,
} from "@/modules/events/lib/event-date-form";
import { ChipButton } from "./chip-button";
import { EventDateRow } from "./event-date-row";
import { QuickAddTray } from "./quick-add-tray";

type EventDateRangesSectionProps = {
  rows: EventDateDraft[];
  onUpdateRow: (id: string, patch: Partial<EventDateDraft>) => void;
  onRemoveRow: (id: string) => void;
  onDuplicateRow: (id: string) => void;
  onAddPreset: (kind: EventDateChipKind) => void;
  disabled?: boolean | undefined;
  /** Per-row inline server error (Settings: a failed create/update). */
  serverErrorByRowId?: ReadonlyMap<string, TranslationKey> | undefined;
  /** Forces the card error banner (Settings: a network failure). */
  bannerOverrideKey?: TranslationKey | null | undefined;
  /** Hide Remove on the sole remaining persisted row (last-date guard). */
  lockedRemoveRowId?: string | undefined;
  emptyTitle: string;
  emptyHint?: string | undefined;
};

/**
 * The inline date editor card: an optional validation banner, a sorted list of
 * editable `EventDateRow`s (each with a range picker), and a quick-add chip tray.
 * Presentational and surface-agnostic — both the create flow and Settings →
 * General own ids/persistence and pass granular callbacks (per spec 0025).
 */
export const EventDateRangesSection = ({
  rows,
  onUpdateRow,
  onRemoveRow,
  onDuplicateRow,
  onAddPreset,
  disabled,
  serverErrorByRowId,
  bannerOverrideKey,
  lockedRemoveRowId,
  emptyTitle,
  emptyHint,
}: EventDateRangesSectionProps) => {
  const t = useTranslation();
  const validations = rows.map((row) => validateEventDateRow(row, rows));
  const hasServerError = (serverErrorByRowId?.size ?? 0) > 0;
  const contentBanner = getCardBannerState(validations);
  const tone: "error" | "warning" | null =
    bannerOverrideKey || hasServerError || contentBanner === "error"
      ? "error"
      : contentBanner === "warning"
        ? "warning"
        : null;
  const bannerKey: TranslationKey | null =
    tone === "error"
      ? (bannerOverrideKey ?? "events.dates.banner.error")
      : tone === "warning"
        ? "events.dates.banner.warning"
        : null;

  return (
    <div className="overflow-hidden rounded-xl border border-border-2 bg-surface">
      {bannerKey && tone ? (
        <div className="border-b border-border-1 p-3">
          <AlertMessage tone={tone} size="sm" className="mb-0">
            {t(bannerKey)}
          </AlertMessage>
        </div>
      ) : null}

      {rows.length === 0 ? (
        <div className="flex items-center gap-3 px-6 py-5 text-xs">
          <div className="grid size-7 place-items-center rounded-md bg-surface-3 text-text-3">
            <CalendarIcon aria-hidden="true" className="size-4" />
          </div>
          <div className="min-w-0">
            <div className="font-medium text-text-2">{emptyTitle}</div>
            {emptyHint ? <div className="text-text-4">{emptyHint}</div> : null}
          </div>
        </div>
      ) : (
        rows.map((row, index) => (
          <EventDateRow
            key={row.id}
            row={row}
            validation={validations[index] ?? { kind: "ok" }}
            serverErrorKey={serverErrorByRowId?.get(row.id) ?? null}
            disabled={disabled}
            removeLocked={row.id === lockedRemoveRowId}
            onUpdate={(patch) => onUpdateRow(row.id, patch)}
            onDuplicate={() => onDuplicateRow(row.id)}
            onRemove={() => onRemoveRow(row.id)}
          />
        ))
      )}

      {disabled ? null : (
        <QuickAddTray>
          {EVENT_DATE_CHIP_KINDS.map((kind) => (
            <ChipButton key={kind} onClick={() => onAddPreset(kind)}>
              {t(EVENT_DATE_CHIP_LABEL_KEYS[kind])}
            </ChipButton>
          ))}
        </QuickAddTray>
      )}
    </div>
  );
};
