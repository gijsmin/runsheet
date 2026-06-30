import { Button } from "@runsheet/ui/components/ui/button";
import { mergeAttributes, Node } from "@tiptap/core";
import {
  type NodeViewProps,
  NodeViewWrapper,
  ReactNodeViewRenderer,
} from "@tiptap/react";
import { ImageIcon, XIcon } from "lucide-react";
import { type ChangeEvent, useRef } from "react";
import type { TemplateUploadHandler } from "../../core/editor-state";

export type SectionImageLabels = { replace: string; remove: string };

/** Node options injected by `useSectionEditor` (kept off the React-context path —
 *  Tiptap node-views don't reliably receive parent context). */
export type SectionImageOptions = {
  resolveImageUrl?: ((fileId: string) => string | undefined) | undefined;
  uploadHandler?: TemplateUploadHandler | undefined;
  labels: SectionImageLabels;
};

const readAttrs = (attrs: Record<string, unknown>) => ({
  fileId: typeof attrs.fileId === "string" ? attrs.fileId : "",
  filename: typeof attrs.filename === "string" ? attrs.filename : "",
  alt: typeof attrs.alt === "string" ? attrs.alt : "",
});

/**
 * The in-editor view for an embedded section image: a soft image area (the real
 * preview when a signed URL is available, otherwise a hatched placeholder), a
 * filename chip, and Replace / remove controls while editing. Matches v3's
 * `editor.rich-text-editing-active` image treatment.
 */
const SectionImageView = (props: NodeViewProps) => {
  const { fileId, filename, alt } = readAttrs(props.node.attrs);
  // The node IS SectionImageNode, so its options are SectionImageOptions.
  const options = props.extension.options as SectionImageOptions;
  const url = fileId ? options.resolveImageUrl?.(fileId) : undefined;
  const editable = props.editor.isEditable;
  const fileRef = useRef<HTMLInputElement>(null);

  const onReplaceFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !options.uploadHandler) return;
    void options.uploadHandler(file).then((id) => {
      if (id) props.updateAttributes({ fileId: id, filename: file.name });
    });
  };

  return (
    <NodeViewWrapper
      as="div"
      data-image=""
      contentEditable={false}
      className="my-2"
    >
      <div className="relative overflow-hidden rounded-md border border-border-2 bg-surface-2">
        {url ? (
          <img
            src={url}
            alt={alt || filename}
            className="block max-h-64 w-full object-contain"
          />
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
        {editable ? (
          <div className="absolute top-2 right-2 flex items-center gap-1">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              className="h-7"
              onClick={() => fileRef.current?.click()}
            >
              {options.labels.replace}
            </Button>
            <Button
              type="button"
              size="icon-sm"
              variant="secondary"
              className="size-7"
              aria-label={options.labels.remove}
              onClick={() => props.deleteNode()}
            >
              <XIcon className="size-4" aria-hidden="true" />
            </Button>
          </div>
        ) : null}
        {filename ? (
          <span className="absolute bottom-2 left-2 inline-flex max-w-[calc(100%-1rem)] items-center gap-1.5 rounded-md bg-foreground/85 px-2 py-1 font-medium text-[11px] text-background">
            <ImageIcon className="size-3 shrink-0" aria-hidden="true" />
            <span className="truncate">{filename}</span>
          </span>
        ) : null}
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={onReplaceFile}
        />
      </div>
    </NodeViewWrapper>
  );
};

/**
 * The section editor's embedded image — a block-level atom whose attrs mirror the
 * domain `image` node (`fileId` + optional `filename`/`alt`/width/alignment), so
 * it round-trips to the strict TemplateDocument. Stored inside `section.content`,
 * never as a top-level block.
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
      labels: { replace: "Replace", remove: "Remove" },
    };
  },

  addAttributes() {
    return {
      fileId: { default: "" },
      filename: { default: null },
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
