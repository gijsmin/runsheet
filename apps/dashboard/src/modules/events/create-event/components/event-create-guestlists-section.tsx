import { useTranslation } from "@runsheet/i18n";
import { CopyIcon, UsersIcon } from "lucide-react";
import { ChipButton } from "@/modules/events/components/chip-button";
import { QuickAddTray } from "@/modules/events/components/quick-add-tray";
import { GUESTLIST_COLORS } from "../constants";
import type { CreateEventGuestlistRow } from "../types";
import { EventCreateGuestlistRow } from "./event-create-guestlist-row";
import { SectionPill } from "./section-pill";
import { SectionPlaceholderRow } from "./section-placeholder-row";

type EventCreateGuestlistsSectionProps = {
  rows: CreateEventGuestlistRow[];
  onChange: (rows: CreateEventGuestlistRow[]) => void;
};

const makeId = (): string =>
  `guestlist-${globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)}`;

export const EventCreateGuestlistsSection = ({
  rows,
  onChange,
}: EventCreateGuestlistsSectionProps) => {
  const t = useTranslation();
  const updateRow = (id: string, patch: Partial<CreateEventGuestlistRow>) =>
    onChange(rows.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  const presets = [
    t("events.create.guestlists.presets.guests"),
    t("events.create.guestlists.presets.crew"),
    t("events.create.guestlists.presets.artists"),
    t("events.create.guestlists.presets.press"),
    t("events.create.guestlists.presets.customList"),
  ];

  return (
    <section aria-labelledby="create-event-guestlists">
      <div className="mb-3 flex flex-wrap items-baseline gap-3 px-0.5">
        <span
          id="create-event-guestlists"
          className="inline-flex items-center gap-2 text-sm font-semibold tracking-tight text-foreground"
        >
          {t("events.create.guestlists.title")}
          <SectionPill variant="required">
            {t("events.create.guestlists.required")}
          </SectionPill>
        </span>
        <span className="text-xs text-text-3">
          {t("events.create.guestlists.helper")}
        </span>
      </div>

      <div className="overflow-hidden rounded-xl border border-border-2 bg-surface">
        {rows.length === 0 ? (
          <SectionPlaceholderRow
            icon={UsersIcon}
            title={t("events.create.guestlists.empty.title")}
            hint={t("events.create.guestlists.empty.hint")}
          />
        ) : (
          rows.map((row) => (
            <EventCreateGuestlistRow
              key={row.id}
              row={row}
              onChange={(patch) => updateRow(row.id, patch)}
              onDuplicate={() => onChange([...rows, { ...row, id: makeId() }])}
              onRemove={() =>
                onChange(rows.filter((item) => item.id !== row.id))
              }
            />
          ))
        )}

        <QuickAddTray>
          {presets.map((label, index) => (
            <ChipButton
              key={label}
              onClick={() =>
                onChange([
                  ...rows,
                  {
                    id: makeId(),
                    name: label,
                    description: "",
                    color:
                      GUESTLIST_COLORS[
                        (rows.length + index) % GUESTLIST_COLORS.length
                      ] ?? GUESTLIST_COLORS[0],
                  },
                ])
              }
            >
              {label}
            </ChipButton>
          ))}
          <span className="ml-auto" />
          <ChipButton
            variant="ghost"
            icon={<CopyIcon aria-hidden="true" className="size-3" />}
            disabled
            title={t("events.create.copyFromEventComingSoon")}
          >
            {t("events.create.copyFromEvent")}
          </ChipButton>
        </QuickAddTray>
      </div>
    </section>
  );
};
