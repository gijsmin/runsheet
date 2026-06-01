import { Button } from "@runsheet/ui/components/ui/button";
import { cn } from "@runsheet/ui/lib/utils";
import { ITEM_ICON_OPTIONS } from "@/modules/items/components/constants";
import { ItemGlyph } from "@/modules/items/components/item-glyph";

export const ItemIconPicker = ({
  value,
  disabled,
  onChange,
}: {
  value: string;
  disabled?: boolean | undefined;
  onChange: (value: string) => void;
}) => (
  <div className="flex flex-wrap items-center gap-1.5">
    {ITEM_ICON_OPTIONS.map((option) => {
      const selected = value === option.key;
      return (
        <button
          key={option.key}
          type="button"
          aria-label={option.label}
          disabled={disabled}
          className={cn(
            "grid size-7 place-items-center rounded-md border border-border-2 bg-surface text-text-2 transition-colors hover:border-border-3 hover:bg-surface-2 disabled:pointer-events-none disabled:opacity-50",
            selected &&
              "border-foreground text-foreground ring-1 ring-foreground ring-offset-2 ring-offset-surface",
          )}
          onClick={() => onChange(option.key)}
        >
          <ItemGlyph icon={option.key} className="size-[15px]" />
        </button>
      );
    })}
    <Button
      type="button"
      size="sm"
      variant="outline"
      disabled
      className="h-7 rounded-md border-dashed px-2.5 text-or text-text-3"
    >
      More...
    </Button>
  </div>
);
