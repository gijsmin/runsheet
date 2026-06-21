import { useTranslation } from "@runsheet/i18n";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@runsheet/ui/components/ui/combobox";
import type { AssignableItemOption } from "@/modules/attendees/lib/assigned-items-types";
import { ItemGlyph } from "@/modules/items/components/item-glyph";

type Props = {
  items: readonly AssignableItemOption[];
  value: AssignableItemOption | null;
  onChange: (next: AssignableItemOption | null) => void;
  /** Controlled popover state so the inline row can size Esc/Enter to it. */
  open: boolean;
  onOpenChange: (open: boolean) => void;
  disabled?: boolean;
};

/**
 * Filterable item picker for the inline assign row: a plain "Item name…" input
 * whose popover opens upward (the row sits near the pane's footer) and lists
 * each eligible item with its glyph. Typing filters by name; selecting fills the
 * input. Built on the shared base-ui Combobox so it shares a11y + theming.
 */
export const CheckInItemSelector = ({
  items,
  value,
  onChange,
  open,
  onOpenChange,
  disabled = false,
}: Props) => {
  const t = useTranslation();

  return (
    <Combobox
      items={items}
      value={value}
      open={open}
      onOpenChange={onOpenChange}
      disabled={disabled}
      itemToStringLabel={(item: AssignableItemOption) => item.name}
      itemToStringValue={(item: AssignableItemOption) => item.id}
      isItemEqualToValue={(item, other) => item.id === other.id}
      onValueChange={(next) => onChange(next ?? null)}
    >
      <ComboboxInput
        autoFocus
        size="sm"
        showTrigger={false}
        placeholder={t("events.checkIn.items.itemNamePlaceholder")}
        aria-label={t("events.checkIn.items.assignItemLabel")}
        className="w-full"
      />
      <ComboboxContent side="top" align="start" className="max-h-72">
        <ComboboxEmpty>{t("events.checkIn.items.selectorEmpty")}</ComboboxEmpty>
        <ComboboxList>
          {(item: AssignableItemOption) => (
            <ComboboxItem key={item.id} value={item} className="gap-2.5">
              <ItemGlyph
                icon={item.icon ?? undefined}
                className="size-4 shrink-0 text-text-2"
              />
              <span className="min-w-0 flex-1 truncate">{item.name}</span>
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
};
