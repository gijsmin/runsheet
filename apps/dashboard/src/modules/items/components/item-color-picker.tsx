import { cn } from "@runsheet/ui/lib/utils";
import { CheckIcon } from "lucide-react";
import { ITEM_COLOR_OPTIONS } from "@/modules/items/components/constants";

export const ItemColorPicker = ({
  value,
  disabled,
  onChange,
}: {
  value: string;
  disabled?: boolean | undefined;
  onChange: (value: string) => void;
}) => (
  <div className="flex flex-wrap items-center gap-1.5">
    {ITEM_COLOR_OPTIONS.map((color) => {
      const selected = value.toLocaleUpperCase() === color;
      return (
        <button
          key={color}
          type="button"
          aria-label={color}
          disabled={disabled}
          className={cn(
            "relative size-6 rounded-md border-2 border-transparent outline outline-1 -outline-offset-1 outline-border-2 transition-transform hover:scale-105 disabled:pointer-events-none disabled:opacity-50",
            selected && "outline-2 outline-offset-1 outline-foreground",
          )}
          style={{ backgroundColor: color }}
          onClick={() => onChange(color)}
        >
          {selected ? (
            <span className="absolute inset-0 grid place-items-center text-white">
              <CheckIcon className="size-3" aria-hidden="true" />
            </span>
          ) : null}
        </button>
      );
    })}
  </div>
);
