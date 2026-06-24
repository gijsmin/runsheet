import { cn } from "@runsheet/ui/lib/utils";
import { type NodeViewProps, NodeViewWrapper } from "@tiptap/react";
import { ImageIcon } from "lucide-react";
import {
  type PointerEvent as ReactPointerEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { useTemplatesEditorContext } from "../../core/editor-context";
import { str } from "./shared";

const MIN_WIDTH = 40;
const FALLBACK_WIDTH = 320;
const FALLBACK_MAX_WIDTH = 720;

/** Map the stored alignment attr to its flex-justify class. */
const justifyClass = (alignment: string): string =>
  alignment === "left"
    ? "justify-start"
    : alignment === "right"
      ? "justify-end"
      : "justify-center";

/**
 * Owns the right-edge resize drag. Tracks the width locally for live feedback
 * (`dragWidth`), then commits it (pinning `widthMode` to "normal") on pointer
 * up. The drag's window listeners are scoped to an `AbortController` so they are
 * torn down both on pointer up and on unmount — without the unmount teardown, a
 * drag still in flight when the node-view unmounts would fire `onMove`/`onUp`
 * against a stale, unmounted component.
 */
const useImageResize = (
  storedWidth: number | null,
  updateAttributes: NodeViewProps["updateAttributes"],
) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const [dragWidth, setDragWidth] = useState<number | null>(null);

  useEffect(
    () => () => {
      abortRef.current?.abort();
    },
    [],
  );

  const startResize = (event: ReactPointerEvent) => {
    event.preventDefault();
    event.stopPropagation();
    const startX = event.clientX;
    const startWidth =
      wrapRef.current?.getBoundingClientRect().width ??
      storedWidth ??
      FALLBACK_WIDTH;
    const maxWidth =
      wrapRef.current?.parentElement?.clientWidth ?? FALLBACK_MAX_WIDTH;
    const widthFor = (clientX: number) =>
      Math.max(
        MIN_WIDTH,
        Math.min(Math.round(startWidth + (clientX - startX)), maxWidth),
      );

    // Abort any prior drag, then scope this drag's listeners to a fresh
    // controller so both pointer up and unmount tear them down.
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const { signal } = controller;

    const onMove = (move: PointerEvent) => setDragWidth(widthFor(move.clientX));
    const onUp = (up: PointerEvent) => {
      controller.abort();
      abortRef.current = null;
      setDragWidth(null);
      updateAttributes({ width: widthFor(up.clientX), widthMode: "normal" });
    };
    window.addEventListener("pointermove", onMove, { signal });
    window.addEventListener("pointerup", onUp, { signal });
  };

  return { wrapRef, width: dragWidth ?? storedWidth, startResize };
};

/** Dashed fallback shown while the `fileId` is loading / unresolved. */
const ImagePlaceholder = ({
  full,
  selected,
  label,
  alt,
}: {
  full: boolean;
  selected: boolean;
  label: string;
  alt: string;
}) => (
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
    <span className="font-medium">{label}</span>
    {alt ? (
      <span className="truncate text-xs" style={{ color: "var(--tpl-muted)" }}>
        {alt}
      </span>
    ) : null}
  </span>
);

/** Right-edge drag handle, shown only when a "normal"-width image is selected. */
const ResizeHandle = ({
  onPointerDown,
}: {
  onPointerDown: (event: ReactPointerEvent) => void;
}) => (
  <span
    role="presentation"
    aria-hidden="true"
    onPointerDown={onPointerDown}
    className="-translate-y-1/2 absolute top-1/2 right-0 h-10 w-1.5 translate-x-1/2 cursor-ew-resize rounded-full border border-white bg-ring/80"
  />
);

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
  const justify = justifyClass(str(node.attrs.alignment));
  const storedWidth =
    typeof node.attrs.width === "number" ? node.attrs.width : null;
  const url = fileId ? resolveImageUrl(fileId) : undefined;
  const { wrapRef, width, startResize } = useImageResize(
    storedWidth,
    updateAttributes,
  );

  return (
    <NodeViewWrapper
      className={cn("my-2 flex", justify)}
      contentEditable={false}
    >
      {url ? (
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
            <ResizeHandle onPointerDown={startResize} />
          ) : null}
        </div>
      ) : (
        <ImagePlaceholder
          full={full}
          selected={selected}
          label={badges.imagePlaceholder}
          alt={alt}
        />
      )}
    </NodeViewWrapper>
  );
};
