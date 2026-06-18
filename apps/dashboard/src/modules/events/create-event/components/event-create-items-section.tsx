import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { CopyIcon, TicketIcon } from "lucide-react";
import { ChipButton } from "@/modules/events/components/chip-button";
import { QuickAddTray } from "@/modules/events/components/quick-add-tray";
import type {
  CreateEventDateRow,
  CreateEventGuestlistRow,
  CreateEventItemRow,
} from "../types";
import { EventCreateItemRow } from "./event-create-item-row";
import { SectionPill } from "./section-pill";
import { SectionPlaceholderRow } from "./section-placeholder-row";

type EventCreateItemsSectionProps = {
  dates: CreateEventDateRow[];
  guestlists: CreateEventGuestlistRow[];
  rows: CreateEventItemRow[];
  onChange: (rows: CreateEventItemRow[]) => void;
};

type ItemPreset = {
  labelKey: Extract<
    TranslationKey,
    | "events.create.items.presets.ticket"
    | "events.create.items.presets.crewWristband"
    | "events.create.items.presets.mealVoucher"
    | "events.create.items.presets.parkingPass"
    | "events.create.items.presets.customItem"
  >;
  category: CreateEventItemRow["category"];
  icon: CreateEventItemRow["icon"];
};

const PRESETS: ReadonlyArray<ItemPreset> = [
  {
    labelKey: "events.create.items.presets.ticket",
    category: "ACCESS",
    icon: "ticket",
  },
  {
    labelKey: "events.create.items.presets.crewWristband",
    category: "ACCESS",
    icon: "badge",
  },
  {
    labelKey: "events.create.items.presets.mealVoucher",
    category: "VOUCHER",
    icon: "utensils",
  },
  {
    labelKey: "events.create.items.presets.parkingPass",
    category: "LOGISTICS",
    icon: "parking-circle",
  },
  {
    labelKey: "events.create.items.presets.customItem",
    category: "OTHER",
    icon: "box",
  },
];

const makeId = (): string =>
  `item-${globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)}`;

export const EventCreateItemsSection = ({
  dates,
  guestlists,
  rows,
  onChange,
}: EventCreateItemsSectionProps) => {
  const t = useTranslation();
  const updateRow = (id: string, patch: Partial<CreateEventItemRow>) =>
    onChange(rows.map((row) => (row.id === id ? { ...row, ...patch } : row)));

  return (
    <section aria-labelledby="create-event-items">
      <div className="mb-3 flex flex-wrap items-baseline gap-3 px-0.5">
        <span
          id="create-event-items"
          className="inline-flex items-center gap-2 text-sm font-semibold tracking-tight text-foreground"
        >
          {t("events.create.items.title")}
          <SectionPill variant="optional">
            {t("events.create.items.optional")}
          </SectionPill>
        </span>
        <span className="text-xs text-text-3">
          {t("events.create.items.helper")}
        </span>
      </div>

      <div className="overflow-hidden rounded-xl border border-border-2 bg-surface">
        {rows.length === 0 ? (
          <SectionPlaceholderRow
            icon={TicketIcon}
            title={t("events.create.items.empty.title")}
            hint={t("events.create.items.empty.hint")}
          />
        ) : (
          rows.map((row) => (
            <EventCreateItemRow
              key={row.id}
              row={row}
              dates={dates}
              guestlists={guestlists}
              onChange={(patch) => updateRow(row.id, patch)}
              onDuplicate={() => onChange([...rows, { ...row, id: makeId() }])}
              onRemove={() =>
                onChange(rows.filter((item) => item.id !== row.id))
              }
            />
          ))
        )}

        <QuickAddTray>
          {PRESETS.map((preset) => {
            const label = t(preset.labelKey);
            return (
              <ChipButton
                key={preset.labelKey}
                onClick={() =>
                  onChange([
                    ...rows,
                    {
                      id: makeId(),
                      name: label,
                      description: "",
                      category: preset.category,
                      appliesToMode: "NOT_DATE_SPECIFIC",
                      dateRowIds: [],
                      guestlistRowIds: [],
                      quantityLimit: "",
                      color: "",
                      icon: preset.icon,
                    },
                  ])
                }
              >
                {label}
              </ChipButton>
            );
          })}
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
