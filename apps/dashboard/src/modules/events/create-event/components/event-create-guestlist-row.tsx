import { useTranslation } from "@runsheet/i18n";
import { ColorPicker } from "@runsheet/ui/components/forms/colorpicker";
import { RowActions } from "@/modules/events/components/row-actions";
import { GUESTLIST_COLORS } from "../constants";
import type { CreateEventGuestlistRow } from "../types";

type EventCreateGuestlistRowProps = {
  row: CreateEventGuestlistRow;
  onChange: (patch: Partial<CreateEventGuestlistRow>) => void;
  onDuplicate: () => void;
  onRemove: () => void;
};

/** Editable guestlist row: color + name first, then description, then actions. */
export const EventCreateGuestlistRow = ({
  row,
  onChange,
  onDuplicate,
  onRemove,
}: EventCreateGuestlistRowProps) => {
  const t = useTranslation();
  return (
    <div className="border-t border-border-1 px-5 py-3 first:border-t-0">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-4">
        <div className="flex min-w-0 items-center gap-2 md:order-1 md:flex-1">
          <ColorPicker
            value={row.color || GUESTLIST_COLORS[0]}
            onValueChange={(color) => onChange({ color })}
            ariaLabel={t("events.create.guestlists.row.colorAriaLabel")}
            triggerSize="sm"
          />
          <input
            type="text"
            value={row.name}
            onChange={(event) => onChange({ name: event.currentTarget.value })}
            aria-label={t("events.create.guestlists.row.nameAriaLabel")}
            className="min-w-0 flex-1 rounded-md bg-transparent px-2 py-1 text-sm font-medium text-foreground placeholder:text-text-4 hover:bg-hover focus:bg-surface focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>
        <input
          type="text"
          value={row.description}
          onChange={(event) =>
            onChange({ description: event.currentTarget.value })
          }
          aria-label={t("events.create.guestlists.row.descriptionAriaLabel")}
          placeholder={t("events.create.guestlists.row.descriptionPlaceholder")}
          className="min-w-0 rounded-md bg-transparent px-2 py-1 text-xs text-text-2 placeholder:text-text-4 hover:bg-hover focus:bg-surface focus:text-foreground focus:outline-none focus:ring-1 focus:ring-primary md:order-2 md:flex-[1.6]"
        />
        <div className="md:order-3 md:ml-auto">
          <RowActions
            onDuplicate={onDuplicate}
            onRemove={onRemove}
            duplicateLabel={t(
              "events.create.guestlists.row.duplicateAriaLabel",
            )}
            removeLabel={t("events.create.guestlists.row.removeAriaLabel")}
          />
        </div>
      </div>
    </div>
  );
};
