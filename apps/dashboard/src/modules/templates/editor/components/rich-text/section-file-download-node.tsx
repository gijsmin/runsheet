import { cn } from "@runsheet/ui/lib/utils";
import { mergeAttributes, Node } from "@tiptap/core";
import {
  type NodeViewProps,
  NodeViewWrapper,
  ReactNodeViewRenderer,
} from "@tiptap/react";
import {
  DownloadIcon,
  FileTextIcon,
  ReplaceIcon,
  Trash2Icon,
} from "lucide-react";
import { type ChangeEvent, useRef, useState } from "react";
import type {
  TemplateMediaPreview,
  TemplateUploadHandler,
} from "../../core/editor-state";
import {
  formatTemplateFileMetadata,
  TEMPLATE_FILE_DOWNLOAD_ACCEPT,
} from "../../lib/template-media-upload";
import { FloatingPopover } from "./floating-popover";
import { RichTextToolbarButton } from "./toolbar-button";

export type SectionFileDownloadOptions = {
  resolveMediaFile?:
    | ((fileId: string) => TemplateMediaPreview | undefined)
    | undefined;
  uploadHandler?: TemplateUploadHandler | undefined;
  labels: {
    menu: string;
    replace: string;
    remove: string;
  };
};

const readAttrs = (
  attrs: Record<string, unknown>,
): {
  fileId: string;
  label: string;
  filename: string;
  previewUrl: string;
  mimeType: string | null;
  sizeBytes: number | null;
} => ({
  fileId: typeof attrs.fileId === "string" ? attrs.fileId : "",
  label: typeof attrs.label === "string" ? attrs.label : "",
  filename: typeof attrs.filename === "string" ? attrs.filename : "",
  previewUrl: typeof attrs.previewUrl === "string" ? attrs.previewUrl : "",
  mimeType: typeof attrs.mimeType === "string" ? attrs.mimeType : null,
  sizeBytes:
    typeof attrs.sizeBytes === "number" && Number.isFinite(attrs.sizeBytes)
      ? attrs.sizeBytes
      : null,
});

const attrsFromUpload = (
  file: File,
  uploaded: TemplateMediaPreview,
): Record<string, unknown> => {
  const name = uploaded.name ?? file.name;
  return {
    fileId: uploaded.id,
    label: name,
    filename: name,
    previewUrl: typeof uploaded.url === "string" ? uploaded.url : null,
    mimeType: uploaded.mimeType ?? file.type,
    sizeBytes: uploaded.sizeBytes ?? file.size,
  };
};

const FileDownloadToolbar = ({
  labels,
  onReplace,
  onRemove,
}: {
  labels: SectionFileDownloadOptions["labels"];
  onReplace: () => void;
  onRemove: () => void;
}) => (
  <div
    role="toolbar"
    aria-label={labels.menu}
    className="dark flex items-center gap-0.5 rounded-md border border-border-2 bg-background p-1 shadow-lg"
  >
    <RichTextToolbarButton label={labels.replace} onClick={onReplace}>
      <ReplaceIcon className="size-4" />
    </RichTextToolbarButton>
    <RichTextToolbarButton label={labels.remove} onClick={onRemove}>
      <Trash2Icon className="size-4" />
    </RichTextToolbarButton>
  </div>
);

const SectionFileDownloadView = (props: NodeViewProps) => {
  const attrs = readAttrs(props.node.attrs);
  const options = props.extension.options as SectionFileDownloadOptions;
  const media = attrs.fileId
    ? options.resolveMediaFile?.(attrs.fileId)
    : undefined;
  const editable = props.editor.isEditable;
  const selected = editable && props.selected;
  const fileRef = useRef<HTMLInputElement>(null);
  const [anchorEl, setAnchorEl] = useState<HTMLDivElement | null>(null);
  const label = attrs.label || attrs.filename || media?.name || "Download";
  const metadata = formatTemplateFileMetadata({
    name: attrs.filename || media?.name || label,
    mimeType: attrs.mimeType ?? media?.mimeType,
    sizeBytes: attrs.sizeBytes ?? media?.sizeBytes,
  });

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
      props.updateAttributes(attrsFromUpload(file, uploaded));
    });
  };

  return (
    <NodeViewWrapper
      as="div"
      data-file-download=""
      contentEditable={false}
      className="my-2"
    >
      {/** biome-ignore lint/a11y/noStaticElementInteractions: atom node selection is driven by ProseMirror node navigation and mousedown, matching the image node behavior. */}
      <div
        ref={setAnchorEl}
        className={cn(
          "flex items-center gap-3 rounded-md border bg-card px-3 py-3 text-[color:var(--tpl-text)] transition-shadow",
          selected
            ? "border-[color:var(--tpl-accent)] ring-1 ring-[color:var(--tpl-accent)]"
            : "border-border-2",
        )}
        onMouseDown={(event) => {
          if (!editable) return;
          event.preventDefault();
          selectNode();
        }}
      >
        <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-md bg-surface-2 text-[color:var(--tpl-accent)]">
          <FileTextIcon className="size-5" aria-hidden="true" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate font-medium text-sm">{label}</span>
          <span className="truncate text-text-3 text-xs uppercase">
            {metadata}
          </span>
        </span>
        <DownloadIcon
          className="size-4 shrink-0 text-text-3"
          aria-hidden="true"
        />
        <input
          ref={fileRef}
          type="file"
          accept={TEMPLATE_FILE_DOWNLOAD_ACCEPT}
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
        <FileDownloadToolbar
          labels={options.labels}
          onReplace={() => fileRef.current?.click()}
          onRemove={() => props.deleteNode()}
        />
      </FloatingPopover>
    </NodeViewWrapper>
  );
};

export const SectionFileDownloadNode = Node.create<SectionFileDownloadOptions>({
  name: "file_download",
  group: "block",
  atom: true,
  selectable: true,
  draggable: false,

  addOptions() {
    return {
      resolveMediaFile: undefined,
      uploadHandler: undefined,
      labels: {
        menu: "File options",
        replace: "Replace",
        remove: "Remove file",
      },
    };
  },

  addAttributes() {
    return {
      fileId: { default: "" },
      label: { default: null },
      previewUrl: { default: null, rendered: false },
      filename: { default: null, rendered: false },
      mimeType: { default: null, rendered: false },
      sizeBytes: { default: null, rendered: false },
    };
  },

  parseHTML() {
    return [{ tag: "div[data-file-download]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, { "data-file-download": "" }),
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(SectionFileDownloadView);
  },
});
