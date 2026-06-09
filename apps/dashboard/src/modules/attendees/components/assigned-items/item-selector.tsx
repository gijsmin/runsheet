import { useTranslation } from "@runsheet/i18n";
import { Badge } from "@runsheet/ui/components/ui/badge";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@runsheet/ui/components/ui/combobox";
import { Input } from "@runsheet/ui/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@runsheet/ui/components/ui/popover";
import { cn } from "@runsheet/ui/lib/utils";
import { ChevronDownIcon, SearchIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { AssignedItemGlyph } from "@/modules/attendees/components/assigned-items/assigned-item-glyph";
import type { AssignableItemOption } from "@/modules/attendees/lib/assigned-items-types";

type ItemSelectorProps = {
  items: readonly AssignableItemOption[];
  value: AssignableItemOption | null;
  onChange: (next: AssignableItemOption | null) => void;
  disabled?: boolean | undefined;
  id?: string | undefined;
  /**
   * `compact` (default) — the inline-editor combobox input.
   * `rich` — the assign-dialog trigger: a tall row showing the selected item's
   * glyph, name, category chip, and date mode, opening a searchable list.
   */
  variant?: "compact" | "rich" | undefined;
  /**
   * Control height for the `compact` variant — `sm` (32px) for dense inline
   * editors that sit beside a quantity stepper. Ignored by `rich`.
   */
  size?: "default" | "sm" | undefined;
};

/**
 * Searchable item picker (edit + assign flows). The eligible list is pre-scoped
 * by the container (server stays authoritative on assignment scope/targeting).
 */
export const ItemSelector = (props: ItemSelectorProps) => {
  if (props.variant === "rich") return <RichItemSelector {...props} />;
  return <CompactItemSelector {...props} />;
};

/** Inline-editor combobox: a single-line searchable input with item rows. */
const CompactItemSelector = ({
  items,
  value,
  onChange,
  disabled = false,
  id,
  size = "default",
}: ItemSelectorProps) => {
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
        size={size}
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

/** Assign-dialog rich trigger: tall selected row + searchable popover list. */
const RichItemSelector = ({
  items,
  value,
  onChange,
  disabled = false,
  id,
}: ItemSelectorProps) => {
  const t = useTranslation();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return items;
    return items.filter(
      (item) =>
        item.name.toLowerCase().includes(query) ||
        (item.category ?? "").toLowerCase().includes(query),
    );
  }, [items, search]);

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setSearch("");
      }}
    >
      <PopoverTrigger
        render={
          <button
            id={id}
            type="button"
            disabled={disabled}
            aria-haspopup="listbox"
            aria-label={
              value ? value.name : t("attendees.items.selectItemPlaceholder")
            }
            className="flex min-h-13 w-full items-center gap-3 rounded-lg border border-border-2 bg-background px-3 py-2 text-left transition-colors hover:border-border-3 disabled:opacity-50 data-[popup-open]:border-brand/50"
          />
        }
      >
        {value ? (
          <span className="flex min-w-0 flex-1 items-center gap-3">
            <AssignedItemGlyph
              icon={value.icon}
              color={value.color}
              size={30}
              className="rounded-xl"
            />
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="flex items-center gap-2">
                <span className="truncate font-semibold text-foreground text-sm">
                  {value.name}
                </span>
                {value.category ? (
                  <Badge variant="secondary" className="shrink-0">
                    {value.category}
                  </Badge>
                ) : null}
              </span>
              <span className="text-text-3 text-xs">
                {value.supportsDates
                  ? t("attendees.items.perDate")
                  : t("attendees.items.noDate")}
              </span>
            </span>
          </span>
        ) : (
          <span className="flex-1 text-sm text-text-3">
            {t("attendees.items.selectItemPlaceholder")}
          </span>
        )}
        <ChevronDownIcon className="size-4 shrink-0 text-text-3" aria-hidden />
      </PopoverTrigger>
      <PopoverContent
        className="w-[var(--anchor-width)] min-w-72 p-0"
        align="start"
        aria-label={t("attendees.items.itemPlaceholder")}
      >
        <div className="relative border-border-1 border-b p-2">
          <SearchIcon
            className="-translate-y-1/2 absolute top-1/2 left-4 size-3.5 text-text-3"
            aria-hidden
          />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t("attendees.items.itemPlaceholder")}
            size="sm"
            className="pl-8"
            autoFocus
          />
        </div>
        <ul
          className="max-h-72 overflow-y-auto p-1"
          aria-label={t("attendees.items.itemPlaceholder")}
        >
          {filtered.length === 0 ? (
            <li className="px-2 py-3 text-center text-sm text-text-3">
              {t("attendees.items.noEligibleItems")}
            </li>
          ) : (
            filtered.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  aria-pressed={value?.id === item.id}
                  onClick={() => {
                    onChange(item);
                    setOpen(false);
                    setSearch("");
                  }}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-sm hover:bg-hover",
                    value?.id === item.id && "bg-hover",
                  )}
                >
                  <AssignedItemGlyph
                    icon={item.icon}
                    color={item.color}
                    size={26}
                  />
                  <span className="min-w-0 flex-1 truncate font-medium">
                    {item.name}
                  </span>
                  {item.category ? (
                    <Badge variant="secondary" className="shrink-0">
                      {item.category}
                    </Badge>
                  ) : null}
                </button>
              </li>
            ))
          )}
        </ul>
      </PopoverContent>
    </Popover>
  );
};
