import { cn } from "@runsheet/ui/lib/utils";
import { mergeAttributes, Node } from "@tiptap/core";
import {
  type NodeViewProps,
  NodeViewWrapper,
  ReactNodeViewRenderer,
} from "@tiptap/react";
import { ImageIcon } from "lucide-react";
import {
  type ChangeEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import type { TemplateUploadHandler } from "../../core/editor-state";
import {
  clampImageWidth,
  createImageResizeSession,
  imageContainerLayout,
  normalizeAlignment,
  normalizeWidth,
  normalizeWidthMode,
} from "../../lib/image-layout";
import { FloatingPopover } from "./floating-popover";
import { ImageToolbar, type ImageToolbarLabels } from "./image-toolbar";

/** Node options injected by `useSectionEditor` (kept off the React-context path —
 *  Tiptap node-views don't reliably receive parent context). */
export type SectionImageOptions = {
  resolveImageUrl?: ((fileId: string) => string | undefined) | undefined;
  uploadHandler?: TemplateUploadHandler | undefined;
  labels: ImageToolbarLabels & { resize: string };
};

const readAttrs = (attrs: Record<string, unknown>) => ({
  fileId: typeof attrs.fileId === "string" ? attrs.fileId : "",
  filename: typeof attrs.filename === "string" ? attrs.filename : "",
  previewUrl: typeof attrs.previewUrl === "string" ? attrs.previewUrl : "",
  alt: typeof attrs.alt === "string" ? attrs.alt : "",
  width: normalizeWidth(attrs.width),
  widthMode: normalizeWidthMode(attrs.widthMode),
  alignment: normalizeAlignment(attrs.alignment),
});

/**
 * The in-editor view for an embedded section image: a soft image area (the real
 * preview when a signed URL is available, otherwise a hatched placeholder), a
 * filename chip, and — when the image is selected — a Floating-UI toolbar
 * (alignment / size / replace / remove) plus a drag-to-resize handle. The
 * container honours `widthMode`/`alignment`/`width` exactly as the runtime
 * renderer does, so the preview matches the published email/page.
 */
const SectionImageView = (props: NodeViewProps) => {
  const { fileId, filename, previewUrl, alt, width, widthMode, alignment } =
    readAttrs(props.node.attrs);
  // The node IS SectionImageNode, so its options are SectionImageOptions.
  const options = props.extension.options as SectionImageOptions;
  const url = previewUrl || (fileId ? options.resolveImageUrl?.(fileId) : "");
  const editable = props.editor.isEditable;
  const selected = editable && props.selected;
  const fileRef = useRef<HTMLInputElement>(null);
  const resizeCleanupRef = useRef<(() => void) | null>(null);
  const [anchorEl, setAnchorEl] = useState<HTMLDivElement | null>(null);

  const layout = imageContainerLayout(widthMode, alignment, width);

  useEffect(
    () => () => {
      resizeCleanupRef.current?.();
      resizeCleanupRef.current = null;
    },
    [],
  );

  const selectNode = () => {
    if (typeof props.getPos !== "function") return;
    const pos = props.getPos();
    if (typeof pos === "number") props.editor.commands.setNodeSelection(pos);
  };

  const onReplaceFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !options.uploadHandler) return;
    void options.uploadHandler(file).then((uploaded) => {
      if (!uploaded) return;
      props.updateAttributes({
        fileId: uploaded.id,
        filename: file.name,
        previewUrl: typeof uploaded.url === "string" ? uploaded.url : null,
      });
    });
  };

  // The available width is the column the image lives in; the resize handle and
  // arrow keys both clamp against it (and the schema bounds) before persisting.
  const availableWidth = () =>
    anchorEl?.parentElement?.getBoundingClientRect().width ??
    anchorEl?.getBoundingClientRect().width ??
    0;
  const applyWidth = (next: number) =>
    props.updateAttributes({ width: next, widthMode: "normal" });

  const onResizePointerDown = (event: ReactPointerEvent) => {
    event.preventDefault();
    event.stopPropagation();
    if (!anchorEl) return;
    const available = availableWidth();
    const startX = event.clientX;
    const startWidth = anchorEl.getBoundingClientRect().width;
    resizeCleanupRef.current?.();
    const session = createImageResizeSession({
      startX,
      startWidth,
      containerWidth: available,
      onResize: applyWidth,
    });
    let cleanupRef: (() => void) | null = null;
    const cleanup = (commitLatest: boolean) => {
      if (commitLatest) {
        session.flush();
      } else {
        session.stop();
      }
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      if (resizeCleanupRef.current === cleanupRef)
        resizeCleanupRef.current = null;
    };
    const onMove = (move: PointerEvent) => {
      session.move(move.clientX);
    };
    const onUp = () => cleanup(true);
    const onCancel = () => cleanup(false);
    cleanupRef = () => cleanup(false);
    resizeCleanupRef.current = cleanupRef;
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
  };

  const onResizeKeyDown = (event: ReactKeyboardEvent) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const current = width ?? anchorEl?.getBoundingClientRect().width ?? 0;
    const step =
      (event.shiftKey ? 50 : 10) * (event.key === "ArrowRight" ? 1 : -1);
    applyWidth(clampImageWidth(current + step, availableWidth()));
  };

  return (
    <NodeViewWrapper
      as="div"
      data-image=""
      contentEditable={false}
      className="my-2"
    >
      {/** biome-ignore lint/a11y/noStaticElementInteractions: an atom image is selected via mousedown (ProseMirror swallows the first click); keyboard users reach it through the editor's node navigation, which drives the same `selected` state. */}
      <div
        ref={setAnchorEl}
        className={cn(
          "relative overflow-hidden rounded-md border bg-surface-2 transition-shadow",
          selected
            ? "border-[color:var(--tpl-accent)] ring-1 ring-[color:var(--tpl-accent)]"
            : "border-border-2",
          layout.className,
        )}
        style={layout.style}
        onMouseDown={(event) => {
          if (!editable) return;
          event.preventDefault();
          selectNode();
        }}
      >
        {url ? (
          <img src={url} alt={alt || filename} className="block w-full" />
        ) : (
          <div
            className="flex h-28 w-full items-center justify-center text-text-4"
            style={{
              backgroundImage:
                "repeating-linear-gradient(45deg, color-mix(in srgb, currentColor 8%, transparent) 0 8px, transparent 8px 16px)",
            }}
            aria-hidden="true"
          >
            <ImageIcon className="size-6" />
          </div>
        )}
        {filename ? (
          <span className="absolute bottom-2 left-2 inline-flex max-w-[calc(100%-1rem)] items-center gap-1.5 rounded-md bg-foreground/85 px-2 py-1 font-medium text-[11px] text-background">
            <ImageIcon className="size-3 shrink-0" aria-hidden="true" />
            <span className="truncate">{filename}</span>
          </span>
        ) : null}
        {selected && widthMode === "normal" ? (
          <button
            type="button"
            aria-label={options.labels.resize}
            onMouseDown={(event) => event.stopPropagation()}
            onPointerDown={onResizePointerDown}
            onKeyDown={onResizeKeyDown}
            className="-translate-y-1/2 absolute top-1/2 right-1.5 h-10 w-1.5 cursor-ew-resize rounded-full bg-foreground/40 shadow-sm transition-colors hover:bg-foreground/70"
          />
        ) : null}
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={onReplaceFile}
        />
      </div>
      <FloatingPopover
        anchor={anchorEl}
        open={selected}
        label={options.labels.menu}
        placement="top"
      >
        <ImageToolbar
          widthMode={widthMode}
          alignment={alignment}
          labels={options.labels}
          onWidthMode={(mode) => props.updateAttributes({ widthMode: mode })}
          onAlignment={(next) => props.updateAttributes({ alignment: next })}
          onReplace={() => fileRef.current?.click()}
          onRemove={() => props.deleteNode()}
        />
      </FloatingPopover>
    </NodeViewWrapper>
  );
};

/**
 * The section editor's embedded image — a block-level atom whose attrs mirror the
 * domain `image` node (`fileId` + optional `filename`/`alt`/`width`/`widthMode`/
 * `alignment`), so it round-trips to the strict TemplateDocument. Stored inside
 * `section.content`, never as a top-level block.
 */
export const SectionImageNode = Node.create<SectionImageOptions>({
  name: "image",
  group: "block",
  atom: true,
  selectable: true,
  draggable: false,

  addOptions() {
    return {
      resolveImageUrl: undefined,
      uploadHandler: undefined,
      labels: {
        menu: "Image options",
        replace: "Replace",
        remove: "Remove image",
        alignLeft: "Align left",
        alignCenter: "Align center",
        alignRight: "Align right",
        sizeNormal: "Normal width",
        sizeFull: "Full width",
        sizeBleed: "Edge to edge",
        resize: "Drag to resize",
      },
    };
  },

  addAttributes() {
    return {
      fileId: { default: "" },
      filename: { default: null },
      previewUrl: { default: null, rendered: false },
      alt: { default: null },
      width: { default: null },
      widthMode: { default: null },
      alignment: { default: null },
    };
  },

  parseHTML() {
    return [{ tag: "div[data-image]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["div", mergeAttributes(HTMLAttributes, { "data-image": "" })];
  },

  addNodeView() {
    return ReactNodeViewRenderer(SectionImageView);
  },
});
