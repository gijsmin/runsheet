import { cn } from "@runsheet/ui/lib/utils";
import { TEMPLATE_TYPE_UI } from "../../lib/template-type-ui";
import type { TemplateType } from "../types";

type TemplateTypeTileSize = "sm" | "md" | "lg";

const TILE_SIZES: Record<TemplateTypeTileSize, string> = {
  sm: "size-7 rounded-md",
  md: "size-9 rounded-lg",
  lg: "size-10 rounded-lg",
};

const ICON_SIZES: Record<TemplateTypeTileSize, string> = {
  sm: "size-4",
  md: "size-5",
  lg: "size-5",
};

/**
 * Rounded, type-tinted icon tile shared by the table rows, mobile cards, create
 * menu/sheet, and empty-state cards. Icon + tint come from the central
 * `TEMPLATE_TYPE_UI` map so every surface stays in lockstep.
 */
export const TemplateTypeTile = ({
  type,
  size = "md",
  className,
}: {
  type: TemplateType;
  size?: TemplateTypeTileSize;
  className?: string;
}) => {
  const { icon: Icon, tileClassName } = TEMPLATE_TYPE_UI[type];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center",
        TILE_SIZES[size],
        tileClassName,
        className,
      )}
    >
      <Icon className={ICON_SIZES[size]} aria-hidden="true" />
    </span>
  );
};
