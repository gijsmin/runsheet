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
import {
  type ImageAlignment,
  type ImageWidthMode,
  isSpanningWidth,
} from "../../lib/image-layout";
import { RichTextToolbarButton } from "./toolbar-button";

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
      className="dark flex items-center gap-0.5 rounded-md border border-border-2 bg-background p-1 shadow-lg"
    >
      <RichTextToolbarButton
        label={labels.alignLeft}
        active={!spanning && alignment === "left"}
        disabled={spanning}
        onClick={() => onAlignment("left")}
      >
        <AlignLeftIcon className="size-4" />
      </RichTextToolbarButton>
      <RichTextToolbarButton
        label={labels.alignCenter}
        active={!spanning && alignment === "center"}
        disabled={spanning}
        onClick={() => onAlignment("center")}
      >
        <AlignCenterIcon className="size-4" />
      </RichTextToolbarButton>
      <RichTextToolbarButton
        label={labels.alignRight}
        active={!spanning && alignment === "right"}
        disabled={spanning}
        onClick={() => onAlignment("right")}
      >
        <AlignRightIcon className="size-4" />
      </RichTextToolbarButton>
      <Divider />
      <RichTextToolbarButton
        label={labels.sizeNormal}
        active={widthMode === "normal"}
        onClick={() => onWidthMode("normal")}
      >
        <RectangleHorizontalIcon className="size-4" />
      </RichTextToolbarButton>
      <RichTextToolbarButton
        label={labels.sizeFull}
        active={widthMode === "full"}
        onClick={() => onWidthMode("full")}
      >
        <StretchHorizontalIcon className="size-4" />
      </RichTextToolbarButton>
      <RichTextToolbarButton
        label={labels.sizeBleed}
        active={widthMode === "bleed"}
        onClick={() => onWidthMode("bleed")}
      >
        <MoveHorizontalIcon className="size-4" />
      </RichTextToolbarButton>
      <Divider />
      <RichTextToolbarButton label={labels.replace} onClick={onReplace}>
        <ReplaceIcon className="size-4" />
      </RichTextToolbarButton>
      <RichTextToolbarButton label={labels.remove} onClick={onRemove}>
        <Trash2Icon className="size-4" />
      </RichTextToolbarButton>
    </div>
  );
};
