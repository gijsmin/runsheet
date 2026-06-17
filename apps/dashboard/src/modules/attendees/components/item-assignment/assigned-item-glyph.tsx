import { cn } from "@runsheet/ui/lib/utils";
import type { CSSProperties } from "react";
import { ItemGlyph } from "@/modules/items/components/item-glyph";

/**
 * Category icon tile for an assigned-item row: a rounded, item-color-tinted
 * square holding the item glyph. Sizes mirror the design (`28px` desktop list,
 * `22px` inline combo, `26px` mobile).
 */
export const AssignedItemGlyph = ({
  icon,
  color,
  size = 28,
  className,
}: {
  icon: string | null | undefined;
  color: string | null | undefined;
  size?: 22 | 26 | 28 | 30 | 40 | undefined;
  className?: string | undefined;
}) => {
  const itemColor = color ?? "#5E6AD2";
  const style: CSSProperties & { "--item-color": string } = {
    "--item-color": itemColor,
    width: size,
    height: size,
    backgroundColor:
      "color-mix(in oklab, var(--item-color) 12%, var(--surface-2))",
    borderColor: "color-mix(in oklab, var(--item-color) 22%, var(--border-2))",
  };
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center rounded-md border",
        className,
      )}
      style={style}
      aria-hidden
    >
      <ItemGlyph icon={icon} className="size-[55%] text-[var(--item-color)]" />
    </span>
  );
};
