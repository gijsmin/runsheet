import { cn } from "@runsheet/ui/lib/utils";
import { type NodeViewProps, NodeViewWrapper } from "@tiptap/react";
import { ImageIcon } from "lucide-react";
import {
  type PointerEvent as ReactPointerEvent,
  useRef,
  useState,
} from "react";
import { useTemplatesEditorContext } from "../../core/editor-context";
import { str } from "./shared";

/**
 * Image block. Renders the actual image once the editor context resolves the
 * `fileId` to a short-lived signed URL (authoring preview only — the document
 * still stores `fileId` alone, never a URL). Falls back to a placeholder while
 * loading / unresolved. `widthMode` "full" bleeds to the card width; "normal"
 * uses an explicit `width` (drag the right-edge handle to resize) or a sensible
 * default, aligned per `alignment`.
 */
export const ImageBlockView = ({
  node,
  selected,
  updateAttributes,
}: NodeViewProps) => {
  const { resolveImageUrl, badges } = useTemplatesEditorContext();
  const fileId = str(node.attrs.fileId);
  const alt = str(node.attrs.alt);
  const full = str(node.attrs.widthMode) === "full";
  const alignment = str(node.attrs.alignment);
  const storedWidth =
    typeof node.attrs.width === "number" ? node.attrs.width : null;
  const url = fileId ? resolveImageUrl(fileId) : undefined;
  const wrapRef = useRef<HTMLDivElement>(null);
  const [dragWidth, setDragWidth] = useState<number | null>(null);
  const width = dragWidth ?? storedWidth;

  const justify =
    alignment === "left"
      ? "justify-start"
      : alignment === "right"
        ? "justify-end"
        : "justify-center";

  // Drag the right-edge handle to resize: track the width locally for live
  // feedback, then commit it (and pin `widthMode` to "normal") on pointer up.
  const startResize = (event: ReactPointerEvent) => {
    event.preventDefault();
    event.stopPropagation();
    const startX = event.clientX;
    const startWidth =
      wrapRef.current?.getBoundingClientRect().width ?? storedWidth ?? 320;
    const maxWidth = wrapRef.current?.parentElement?.clientWidth ?? 720;
    const clampWidth = (raw: number) =>
      Math.max(40, Math.min(Math.round(raw), maxWidth));
    const onMove = (move: PointerEvent) =>
      setDragWidth(clampWidth(startWidth + (move.clientX - startX)));
    const onUp = (up: PointerEvent) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      setDragWidth(null);
      updateAttributes({
        width: clampWidth(startWidth + (up.clientX - startX)),
        widthMode: "normal",
      });
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  if (!url) {
    return (
      <NodeViewWrapper
        className={cn("my-2 flex", justify)}
        contentEditable={false}
      >
        <span
          className={cn(
            "flex items-center gap-2 rounded-lg border border-dashed bg-surface px-3 py-2 text-sm",
            full && "w-full",
            selected && "ring-2 ring-ring/50",
          )}
          style={{ borderColor: "var(--tpl-border)" }}
        >
          <ImageIcon
            className="size-4 shrink-0"
            style={{ color: "var(--tpl-muted)" }}
            aria-hidden="true"
          />
          <span className="font-medium">{badges.imagePlaceholder}</span>
          {alt ? (
            <span
              className="truncate text-xs"
              style={{ color: "var(--tpl-muted)" }}
            >
              {alt}
            </span>
          ) : null}
        </span>
      </NodeViewWrapper>
    );
  }

  return (
    <NodeViewWrapper
      className={cn("my-2 flex", justify)}
      contentEditable={false}
    >
      <div
        ref={wrapRef}
        className={cn(
          "relative max-w-full",
          full ? "w-full" : !width && "max-w-sm",
        )}
        style={!full && width ? { width: `${width}px` } : undefined}
      >
        <img
          src={url}
          alt={alt}
          className={cn(
            "block h-auto w-full max-w-full rounded-md",
            selected && "ring-2 ring-ring/50",
          )}
        />
        {selected && !full ? (
          <span
            role="presentation"
            aria-hidden="true"
            onPointerDown={startResize}
            className="-translate-y-1/2 absolute top-1/2 right-0 h-10 w-1.5 translate-x-1/2 cursor-ew-resize rounded-full border border-white bg-ring/80"
          />
        ) : null}
      </div>
    </NodeViewWrapper>
  );
};
