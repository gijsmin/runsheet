import { useTranslation } from "@runsheet/i18n";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@runsheet/ui/components/ui/combobox";
import { AssignedItemGlyph } from "@/modules/attendees/components/assigned-items/assigned-item-glyph";
import type { AssignableItemOption } from "@/modules/attendees/lib/assigned-items-types";

/**
 * Searchable item picker (edit + assign flows). Shows the item glyph and name;
 * the eligible list is pre-scoped by the container (server stays authoritative
 * on assignment scope/targeting).
 */
export const ItemSelector = ({
  items,
  value,
  onChange,
  disabled = false,
  id,
}: {
  items: readonly AssignableItemOption[];
  value: AssignableItemOption | null;
  onChange: (next: AssignableItemOption | null) => void;
  disabled?: boolean | undefined;
  id?: string | undefined;
}) => {
  const t = useTranslation();
  return (
    <Combobox
      items={items as AssignableItemOption[]}
      value={value}
      disabled={disabled}
      itemToStringLabel={(item) => item.name}
      itemToStringValue={(item) => item.id}
      isItemEqualToValue={(item, current) => item.id === current.id}
      onValueChange={(next) => onChange(next ?? null)}
    >
      <ComboboxInput
        id={id}
        showClear
        showTrigger={false}
        aria-label={t("attendees.items.itemPlaceholder")}
        placeholder={t("attendees.items.itemPlaceholder")}
      />
      <ComboboxContent>
        <ComboboxEmpty>{t("attendees.items.noEligibleItems")}</ComboboxEmpty>
        <ComboboxList aria-label={t("attendees.items.itemPlaceholder")}>
          {(item: AssignableItemOption) => (
            <ComboboxItem key={item.id} value={item}>
              <AssignedItemGlyph
                icon={item.icon}
                color={item.color}
                size={22}
              />
              <span className="min-w-0 flex-1 truncate font-medium">
                {item.name}
              </span>
              {item.category ? (
                <span className="shrink-0 text-text-3 text-xs">
                  {item.category}
                </span>
              ) : null}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
};
