import { cn } from "@runsheet/ui/lib/utils";
import {
  NodeViewContent,
  type NodeViewProps,
  NodeViewWrapper,
} from "@tiptap/react";
import {
  FileDownIcon,
  ImageIcon,
  MapPinIcon,
  SparklesIcon,
  VariableIcon,
} from "lucide-react";
import { useTemplatesEditorContext } from "../core/editor-context";

const str = (value: unknown): string =>
  typeof value === "string" ? value : "";

/**
 * These node views consume the `--tpl-*` CSS variables published by the editor
 * canvas root (see `getTemplateStyleVars`), so they reflect the live template
 * style configuration. The variables always cascade from the canvas; no brand
 * hex is hardcoded here.
 */

/** Inline variable token. Renders the catalog label; never a resolved value. */
export const VariablePillView = ({ node, selected }: NodeViewProps) => {
  const { resolveVariableLabel } = useTemplatesEditorContext();
  const scope = str(node.attrs.scope);
  const key = str(node.attrs.key);
  const label = resolveVariableLabel(scope, key);
  return (
    <NodeViewWrapper
      as="span"
      data-variable=""
      className={cn(
        "mx-0.5 inline-flex select-none items-center gap-1 rounded px-1.5 py-0.5 align-baseline font-medium text-xs",
        selected && "ring-2 ring-ring/50",
        !label && "bg-surface-2 text-text-3",
      )}
      style={
        label
          ? {
              backgroundColor: "var(--tpl-accent-soft)",
              color: "var(--tpl-accent)",
            }
          : undefined
      }
      contentEditable={false}
    >
      <VariableIcon className="size-3 shrink-0" aria-hidden="true" />
      {label ?? (`${scope}.${key}` || "Unknown variable")}
    </NodeViewWrapper>
  );
};

const CALLOUT_TONE: Record<string, string> = {
  info: "border-status-blue/40 bg-status-blue-soft",
  success: "border-status-green/40 bg-status-green-soft",
  warning: "border-status-yellow/40 bg-status-yellow-soft",
  danger: "border-status-red/40 bg-status-red-soft",
};

/** Callout block: tone-styled container with editable children. */
export const CalloutBlockView = ({ node }: NodeViewProps) => {
  const tone = str(node.attrs.tone) || "info";
  return (
    <NodeViewWrapper
      className={cn(
        "my-2 rounded-lg border px-3 py-2 text-sm",
        CALLOUT_TONE[tone] ?? CALLOUT_TONE.info,
      )}
    >
      <NodeViewContent />
    </NodeViewWrapper>
  );
};

/** Static button block (generic / email / order variants share this view). */
export const ButtonBlockView = ({ node, selected }: NodeViewProps) => {
  const label = str(node.attrs.label) || "Button";
  return (
    <NodeViewWrapper
      className={cn("my-2 flex", selected && "rounded ring-2 ring-ring/50")}
      contentEditable={false}
    >
      <span
        className="inline-flex select-none items-center rounded-md px-3 py-1.5 font-medium text-sm"
        style={{
          backgroundColor: "var(--tpl-accent)",
          color: "var(--tpl-content-bg)",
        }}
      >
        {label}
      </span>
    </NodeViewWrapper>
  );
};

/** Divider block. */
export const DividerBlockView = ({ selected }: NodeViewProps) => (
  <NodeViewWrapper
    className={cn("my-3", selected && "rounded ring-2 ring-ring/50")}
    contentEditable={false}
  >
    <hr className="border-t" style={{ borderColor: "var(--tpl-border)" }} />
  </NodeViewWrapper>
);

type MediaConfig = {
  icon: typeof ImageIcon;
  placeholderKey:
    | "imagePlaceholder"
    | "fileDownloadPlaceholder"
    | "mapLinkPlaceholder";
};

const mediaBlockView = ({ icon: Icon, placeholderKey }: MediaConfig) =>
  function MediaBlockView({ node, selected }: NodeViewProps) {
    const { badges } = useTemplatesEditorContext();
    const detail =
      str(node.attrs.alt) || str(node.attrs.label) || str(node.attrs.fileId);
    return (
      <NodeViewWrapper
        className={cn(
          "my-2 flex items-center gap-2 rounded-lg border border-dashed bg-surface px-3 py-2 text-sm",
          selected && "ring-2 ring-ring/50",
        )}
        style={{ borderColor: "var(--tpl-border)" }}
        contentEditable={false}
      >
        <Icon
          className="size-4 shrink-0"
          style={{ color: "var(--tpl-muted)" }}
          aria-hidden="true"
        />
        <span className="font-medium">{badges[placeholderKey]}</span>
        {detail ? (
          <span
            className="truncate text-xs"
            style={{ color: "var(--tpl-muted)" }}
          >
            {detail}
          </span>
        ) : null}
      </NodeViewWrapper>
    );
  };

export const ImageBlockView = mediaBlockView({
  icon: ImageIcon,
  placeholderKey: "imagePlaceholder",
});
export const FileDownloadBlockView = mediaBlockView({
  icon: FileDownIcon,
  placeholderKey: "fileDownloadPlaceholder",
});
export const MapLinkBlockView = mediaBlockView({
  icon: MapPinIcon,
  placeholderKey: "mapLinkPlaceholder",
});

/** Dynamic placeholder block — never fetches or resolves data. */
export const DynamicBlockView = ({ node, selected }: NodeViewProps) => {
  const { resolveBlockLabel, badges } = useTemplatesEditorContext();
  const label = resolveBlockLabel(node.type.name);
  return (
    <NodeViewWrapper
      className={cn(
        "my-2 rounded-lg border bg-surface px-3 py-3",
        selected && "ring-2 ring-ring/50",
      )}
      style={{ borderColor: "var(--tpl-border)" }}
      contentEditable={false}
    >
      <div className="flex items-center gap-2">
        <SparklesIcon
          className="size-4 shrink-0"
          style={{ color: "var(--tpl-accent)" }}
          aria-hidden="true"
        />
        <span className="font-medium text-sm">{label}</span>
        <span className="rounded bg-status-yellow-soft px-1.5 py-0.5 font-medium text-status-yellow-fg text-xxs">
          {badges.requiresRendering}
        </span>
      </div>
      <p className="mt-1 text-xs" style={{ color: "var(--tpl-muted)" }}>
        {badges.placeholderOnly}
      </p>
    </NodeViewWrapper>
  );
};
