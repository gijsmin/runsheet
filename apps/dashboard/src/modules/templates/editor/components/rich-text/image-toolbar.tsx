import { Button } from "@runsheet/ui/components/ui/button";
import {
  AlignCenterIcon,
  AlignLeftIcon,
  AlignRightIcon,
  MoveHorizontalIcon,
  RectangleHorizontalIcon,
  ReplaceIcon,
  StretchHorizontalIcon,
  Trash2Icon,
} from "lucide-react";
import type { ReactNode } from "react";
import { EDITOR_ICON_BUTTON_CLASS } from "../../lib/editor-control-styles";
import {
  type ImageAlignment,
  type ImageWidthMode,
  isSpanningWidth,
} from "../../lib/image-layout";

export type ImageToolbarLabels = {
  menu: string;
  replace: string;
  remove: string;
  alignLeft: string;
  alignCenter: string;
  alignRight: string;
  sizeNormal: string;
  sizeFull: string;
  sizeBleed: string;
};

const ToolbarButton = ({
  label,
  active,
  disabled,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) => (
  <Button
    type="button"
    size="icon-sm"
    variant="ghost"
    className={EDITOR_ICON_BUTTON_CLASS}
    aria-label={label}
    aria-pressed={active ?? false}
    disabled={disabled}
    // Keep the editor's node selection while clicking a control.
    onMouseDown={(event) => event.preventDefault()}
    onClick={onClick}
  >
    {children}
  </Button>
);

const Divider = () => (
  <span aria-hidden="true" className="mx-0.5 h-5 w-px bg-foreground/15" />
);

/**
 * The selected-image floating toolbar (Floating UI anchored): alignment, size
 * (normal / full / edge-to-edge), Replace and Remove. Alignment is disabled in
 * the spanning sizes, where it has no effect — mirroring the runtime renderer.
 * Styling matches the section bubble toolbar (`dark` + icon-button treatment).
 */
export const ImageToolbar = ({
  widthMode,
  alignment,
  labels,
  onWidthMode,
  onAlignment,
  onReplace,
  onRemove,
}: {
  widthMode: ImageWidthMode;
  alignment: ImageAlignment;
  labels: ImageToolbarLabels;
  onWidthMode: (mode: ImageWidthMode) => void;
  onAlignment: (alignment: ImageAlignment) => void;
  onReplace: () => void;
  onRemove: () => void;
}) => {
  const spanning = isSpanningWidth(widthMode);
  return (
    <div
      role="toolbar"
      aria-label={labels.menu}
      className="dark flex items-center gap-0.5 rounded-md border border-border-2 bg-surface p-1 shadow-lg"
    >
      <ToolbarButton
        label={labels.alignLeft}
        active={!spanning && alignment === "left"}
        disabled={spanning}
        onClick={() => onAlignment("left")}
      >
        <AlignLeftIcon className="size-4" />
      </ToolbarButton>
      <ToolbarButton
        label={labels.alignCenter}
        active={!spanning && alignment === "center"}
        disabled={spanning}
        onClick={() => onAlignment("center")}
      >
        <AlignCenterIcon className="size-4" />
      </ToolbarButton>
      <ToolbarButton
        label={labels.alignRight}
        active={!spanning && alignment === "right"}
        disabled={spanning}
        onClick={() => onAlignment("right")}
      >
        <AlignRightIcon className="size-4" />
      </ToolbarButton>
      <Divider />
      <ToolbarButton
        label={labels.sizeNormal}
        active={widthMode === "normal"}
        onClick={() => onWidthMode("normal")}
      >
        <RectangleHorizontalIcon className="size-4" />
      </ToolbarButton>
      <ToolbarButton
        label={labels.sizeFull}
        active={widthMode === "full"}
        onClick={() => onWidthMode("full")}
      >
        <StretchHorizontalIcon className="size-4" />
      </ToolbarButton>
      <ToolbarButton
        label={labels.sizeBleed}
        active={widthMode === "bleed"}
        onClick={() => onWidthMode("bleed")}
      >
        <MoveHorizontalIcon className="size-4" />
      </ToolbarButton>
      <Divider />
      <ToolbarButton label={labels.replace} onClick={onReplace}>
        <ReplaceIcon className="size-4" />
      </ToolbarButton>
      <ToolbarButton label={labels.remove} onClick={onRemove}>
        <Trash2Icon className="size-4" />
      </ToolbarButton>
    </div>
  );
};
