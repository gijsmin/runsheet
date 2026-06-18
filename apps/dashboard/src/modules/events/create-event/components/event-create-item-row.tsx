import { useTranslation } from "@runsheet/i18n";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@runsheet/ui/components/ui/select";
import { RowActions } from "@/modules/events/components/row-actions";
import { itemCategoryIcon } from "../lib/item-category-icon";
import type {
  CreateEventDateRow,
  CreateEventGuestlistRow,
  CreateEventItemRow,
} from "../types";
import { AppliesToControl } from "./applies-to-control";
import { GuestlistTargetControl } from "./guestlist-target-control";

type EventCreateItemRowProps = {
  row: CreateEventItemRow;
  dates: CreateEventDateRow[];
  guestlists: CreateEventGuestlistRow[];
  onChange: (patch: Partial<CreateEventItemRow>) => void;
  onDuplicate: () => void;
  onRemove: () => void;
};

/** Editable item row: icon + name first, then category, applies-to, guestlists, actions. */
export const EventCreateItemRow = ({
  row,
  dates,
  guestlists,
  onChange,
  onDuplicate,
  onRemove,
}: EventCreateItemRowProps) => {
  const t = useTranslation();
  const Icon = itemCategoryIcon(row.icon);
  const categoryLabels: Record<CreateEventItemRow["category"], string> = {
    ACCESS: t("events.create.items.category.access"),
    VOUCHER: t("events.create.items.category.voucher"),
    LOGISTICS: t("events.create.items.category.logistics"),
    EQUIPMENT: t("events.create.items.category.equipment"),
    MERCH: t("events.create.items.category.merch"),
    OTHER: t("events.create.items.category.other"),
  };
  return (
    <div className="border-t border-border-1 px-5 py-3 first:border-t-0">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-4">
        <div className="flex min-w-0 items-center gap-2 md:order-1 md:flex-1">
          <button
            type="button"
            aria-label={t("events.create.items.row.iconAriaLabel")}
            className="grid size-6 place-items-center rounded-md bg-surface-3 text-text-2 hover:bg-surface hover:text-foreground hover:ring-1 hover:ring-border-3"
          >
            <Icon aria-hidden="true" className="size-3" />
          </button>
          <input
            type="text"
            value={row.name}
            onChange={(event) => onChange({ name: event.currentTarget.value })}
            aria-label={t("events.create.items.row.nameAriaLabel")}
            className="min-w-0 flex-1 rounded-md bg-transparent px-2 py-1 text-sm font-medium text-foreground placeholder:text-text-4 hover:bg-hover focus:bg-surface focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>

        <div className="md:order-2 md:w-36">
          <Select
            value={row.category}
            onValueChange={(value) =>
              onChange({ category: value as CreateEventItemRow["category"] })
            }
          >
            <SelectTrigger
              size="sm"
              className="h-7 border-transparent bg-transparent text-xs text-text-2 hover:bg-hover"
              aria-label={t("events.create.items.row.categoryAriaLabel")}
            >
              <SelectValue>{categoryLabels[row.category]}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ACCESS">
                {t("events.create.items.category.access")}
              </SelectItem>
              <SelectItem value="VOUCHER">
                {t("events.create.items.category.voucher")}
              </SelectItem>
              <SelectItem value="LOGISTICS">
                {t("events.create.items.category.logistics")}
              </SelectItem>
              <SelectItem value="EQUIPMENT">
                {t("events.create.items.category.equipment")}
              </SelectItem>
              <SelectItem value="MERCH">
                {t("events.create.items.category.merch")}
              </SelectItem>
              <SelectItem value="OTHER">
                {t("events.create.items.category.other")}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="md:order-3 md:w-56">
          <AppliesToControl
            dateRowIds={row.dateRowIds}
            dates={dates}
            onChange={onChange}
          />
        </div>

        <div className="md:order-4 md:w-44">
          <GuestlistTargetControl
            guestlistRowIds={row.guestlistRowIds}
            guestlists={guestlists}
            onChange={onChange}
          />
        </div>

        <div className="md:order-5 md:ml-auto">
          <RowActions
            onDuplicate={onDuplicate}
            onRemove={onRemove}
            duplicateLabel={t("events.create.items.row.duplicateAriaLabel")}
            removeLabel={t("events.create.items.row.removeAriaLabel")}
          />
        </div>
      </div>
    </div>
  );
};
