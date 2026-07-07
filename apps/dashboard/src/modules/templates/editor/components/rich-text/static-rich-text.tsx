import { useTranslation } from "@runsheet/i18n";
import { cn } from "@runsheet/ui/lib/utils";
import type {
  BlockNode,
  InlineNode,
  Mark,
  VariableNode,
} from "@runsheet/validation";
import { DownloadIcon, FileTextIcon, ImageIcon } from "lucide-react";
import { createContext, type ReactNode, useContext, useState } from "react";
import type { TemplateMediaPreview } from "../../core/editor-state";
import { VARIABLE_PILL_STYLE } from "../../lib/editor-control-styles";
import {
  imageContainerLayout,
  normalizeAlignment,
  normalizeWidth,
  normalizeWidthMode,
} from "../../lib/image-layout";
import { formatTemplateFileMetadata } from "../../lib/template-media-upload";
import type {
  VariablePresentation,
  VariableScopeGroup,
} from "../../registries/template-variable-catalog";
import { VariablePicker } from "../variable-picker";
import { CALLOUT_ICONS, calloutStyle, readCalloutTone } from "./callout-style";
import {
  FLOATING_PICKER_PANEL_CLASS,
  FloatingPopover,
} from "./floating-popover";
import { humanizeVariableKey } from "./variable-label";

/**
 * Static, read-only render of a section body (the inactive-section preview). Pure
 * presentation of the text-structural blocks plus embedded images; links render
 * as styled, non-navigable text (this is an editor preview, not the published
 * page).
 *
 * When a `StaticEditContext` is provided (an idle but editable section), the
 * variable pills become clickable: clicking one opens the catalog popover and
 * swaps the variable in place — so a variable is editable in one click without
 * first selecting the section. Read-only previews omit the context and stay flat.
 */

type Resolve = ((fileId: string) => string | undefined) | undefined;
type ResolveMedia =
  | ((fileId: string) => TemplateMediaPreview | undefined)
  | undefined;

type StaticEditApi = {
  variableCatalog: VariableScopeGroup[];
  onEditVariable: (node: VariableNode, attrs: VariableNode["attrs"]) => void;
};

const StaticEditContext = createContext<StaticEditApi | null>(null);

const PILL_CLASS =
  "mx-0.5 inline-flex select-none items-center rounded-sm border px-1 align-baseline font-medium font-mono text-[0.95em]";

const VariablePill = ({ node }: { node: VariableNode }) => {
  const t = useTranslation();
  const edit = useContext(StaticEditContext);
  const [open, setOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null);
  const label = humanizeVariableKey(node.attrs.key) || "Variable";

  if (!edit) {
    return (
      <span className={PILL_CLASS} style={VARIABLE_PILL_STYLE}>
        {label}
      </span>
    );
  }

  return (
    <>
      <button
        type="button"
        ref={setAnchorEl}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={cn(
          PILL_CLASS,
          "cursor-pointer transition hover:brightness-95",
        )}
        style={VARIABLE_PILL_STYLE}
        // Toggle on mousedown + preventDefault (matches the active pill); stop the
        // click from bubbling so the card doesn't select the section — the swap
        // happens in place while the section stays idle.
        onMouseDown={(event) => {
          event.preventDefault();
          setOpen((value) => !value);
        }}
        onClick={(event) => event.stopPropagation()}
      >
        {label}
      </button>
      <FloatingPopover
        anchor={anchorEl}
        open={open}
        label={t("templates.editor.variablePicker.title")}
        onOpenChange={setOpen}
        placement="top"
        trapFocus
      >
        <div className={FLOATING_PICKER_PANEL_CLASS}>
          <VariablePicker
            variableCatalog={edit.variableCatalog}
            onSelect={(entry: VariablePresentation) =>
              edit.onEditVariable(node, { scope: entry.scope, key: entry.key })
            }
            onClose={() => setOpen(false)}
          />
        </div>
      </FloatingPopover>
    </>
  );
};

const withMarks = (text: ReactNode, marks: Mark[] | undefined): ReactNode => {
  let node = text;
  for (const mark of marks ?? []) {
    if (mark.type === "bold") node = <strong>{node}</strong>;
    else if (mark.type === "italic") node = <em>{node}</em>;
    else if (mark.type === "underline") node = <u>{node}</u>;
    else if (mark.type === "link")
      node = (
        <span className="text-[color:var(--tpl-accent)] underline">{node}</span>
      );
  }
  return node;
};

const InlineContent = ({ content }: { content: InlineNode[] | undefined }) => (
  <>
    {(content ?? []).map((node, index) =>
      node.type === "text" ? (
        <span key={index}>{withMarks(node.text, node.marks)}</span>
      ) : (
        <VariablePill key={index} node={node} />
      ),
    )}
  </>
);

/** Read-only embedded image: the preview when a URL resolves, else the v3 soft
 *  placeholder; always carries the filename chip. No edit controls. */
const StaticImage = ({
  node,
  resolveImageUrl,
}: {
  node: Extract<BlockNode, { type: "image" }>;
  resolveImageUrl: Resolve;
}) => {
  const filename = node.attrs.filename ?? "";
  const url = node.attrs.fileId
    ? resolveImageUrl?.(node.attrs.fileId)
    : undefined;
  const layout = imageContainerLayout(
    normalizeWidthMode(node.attrs.widthMode),
    normalizeAlignment(node.attrs.alignment),
    normalizeWidth(node.attrs.width),
  );
  return (
    <div
      className={cn(
        "relative my-2 overflow-hidden rounded-md border border-border-2 bg-surface-2",
        layout.className,
      )}
      style={layout.style}
    >
      {url ? (
        <img
          src={url}
          alt={node.attrs.alt ?? filename}
          className="block w-full"
        />
      ) : (
        <div
          className="flex h-24 w-full items-center justify-center text-text-4"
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
    </div>
  );
};

const StaticFileDownload = ({
  node,
  resolveMediaFile,
}: {
  node: Extract<BlockNode, { type: "file_download" }>;
  resolveMediaFile: ResolveMedia;
}) => {
  const attrs = node.attrs as typeof node.attrs & {
    filename?: string | undefined;
    mimeType?: string | undefined;
    sizeBytes?: number | undefined;
  };
  const media = attrs.fileId ? resolveMediaFile?.(attrs.fileId) : undefined;
  const name = attrs.filename ?? media?.name ?? attrs.label ?? "Download";
  const metadata = formatTemplateFileMetadata({
    name,
    mimeType: attrs.mimeType ?? media?.mimeType,
    sizeBytes: attrs.sizeBytes ?? media?.sizeBytes,
  });
  return (
    <div className="my-2 flex items-center gap-3 rounded-md border border-border-2 bg-card px-3 py-3 text-[color:var(--tpl-text)]">
      <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-md bg-surface-2 text-[color:var(--tpl-accent)]">
        <FileTextIcon className="size-5" aria-hidden="true" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-medium text-sm">{name}</span>
        <span className="truncate text-text-3 text-xs uppercase">
          {metadata}
        </span>
      </span>
      <DownloadIcon
        className="size-4 shrink-0 text-text-3"
        aria-hidden="true"
      />
    </div>
  );
};

const ListItems = ({
  node,
  resolveImageUrl,
  resolveMediaFile,
  compact,
}: {
  node: BlockNode;
  resolveImageUrl: Resolve;
  resolveMediaFile: ResolveMedia;
  compact?: boolean;
}): ReactNode => {
  if (node.type !== "bulletList" && node.type !== "orderedList") return null;
  return node.content.map((item, index) => (
    <li key={index}>
      {item.content.map((child, childIndex) => (
        <Block
          key={childIndex}
          node={child}
          resolveImageUrl={resolveImageUrl}
          resolveMediaFile={resolveMediaFile}
          compact={compact === true}
        />
      ))}
    </li>
  ));
};

const Block = ({
  node,
  resolveImageUrl,
  resolveMediaFile,
  compact = false,
}: {
  node: BlockNode;
  resolveImageUrl: Resolve;
  resolveMediaFile: ResolveMedia;
  compact?: boolean;
}): ReactNode => {
  switch (node.type) {
    case "paragraph":
      return (
        <p
          className={
            compact
              ? "text-sm leading-[1.55] text-[color:var(--tpl-muted)]"
              : ""
          }
        >
          <InlineContent content={node.content} />
        </p>
      );
    case "heading":
      return compact ? (
        <h3 className="font-semibold text-sm leading-[1.35]">
          <InlineContent content={node.content} />
        </h3>
      ) : node.attrs.level === 2 ? (
        <h2>
          <InlineContent content={node.content} />
        </h2>
      ) : (
        <h3>
          <InlineContent content={node.content} />
        </h3>
      );
    case "bulletList":
      return (
        <ul className="list-disc pl-5">
          <ListItems
            node={node}
            resolveImageUrl={resolveImageUrl}
            resolveMediaFile={resolveMediaFile}
            compact={compact}
          />
        </ul>
      );
    case "orderedList":
      return (
        <ol className="list-decimal pl-5">
          <ListItems
            node={node}
            resolveImageUrl={resolveImageUrl}
            resolveMediaFile={resolveMediaFile}
            compact={compact}
          />
        </ol>
      );
    case "divider":
      return (
        <div className="my-1 py-2">
          <hr className="border-0 border-border-2 border-t" />
        </div>
      );
    case "callout": {
      const tone = readCalloutTone(node.attrs.tone);
      const Icon = CALLOUT_ICONS[tone];
      const style = calloutStyle(tone);
      return (
        <div
          data-callout=""
          className="my-2 flex gap-[13px] rounded-[10px] border px-[17px] py-[15px]"
          style={{
            backgroundColor: style.backgroundColor,
            borderColor: style.borderColor,
          }}
        >
          <Icon
            className="mt-px size-5 shrink-0"
            style={{ color: style.color }}
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1 space-y-[3px]">
            {node.content.map((child, index) => (
              <Block
                key={index}
                node={child}
                resolveImageUrl={resolveImageUrl}
                resolveMediaFile={resolveMediaFile}
                compact
              />
            ))}
          </div>
        </div>
      );
    }
    case "image":
      return <StaticImage node={node} resolveImageUrl={resolveImageUrl} />;
    case "file_download":
      return (
        <StaticFileDownload node={node} resolveMediaFile={resolveMediaFile} />
      );
    default:
      return null;
  }
};

export const StaticRichText = ({
  content,
  resolveImageUrl,
  resolveMediaFile,
  variableCatalog,
  onEditVariable,
}: {
  content: BlockNode[];
  resolveImageUrl?: Resolve;
  resolveMediaFile?: ResolveMedia;
  /** When both are set, the variable pills become single-click editable. */
  variableCatalog?: VariableScopeGroup[] | undefined;
  onEditVariable?:
    | ((node: VariableNode, attrs: VariableNode["attrs"]) => void)
    | undefined;
}) => {
  if (content.length === 0) return null;
  const body = (
    <div
      className={cn(
        // leading-6 mirrors the active editor (EDITOR_PROSE) so a section's line
        // height doesn't shift between its selected (Tiptap) and idle (static) views.
        "space-y-2 text-sm text-[color:var(--tpl-text)] leading-6",
        "[&_h2]:font-semibold [&_h2]:text-base [&_h2]:text-[color:var(--tpl-text)]",
        "[&_h3]:font-semibold [&_h3]:text-sm [&_h3]:text-[color:var(--tpl-text)]",
      )}
    >
      {content.map((node, index) => (
        <Block
          key={index}
          node={node}
          resolveImageUrl={resolveImageUrl}
          resolveMediaFile={resolveMediaFile}
        />
      ))}
    </div>
  );
  if (!onEditVariable || !variableCatalog) return body;
  return (
    <StaticEditContext value={{ variableCatalog, onEditVariable }}>
      {body}
    </StaticEditContext>
  );
};
