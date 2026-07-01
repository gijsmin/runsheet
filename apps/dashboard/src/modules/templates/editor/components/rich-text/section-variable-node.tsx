import { useTranslation } from "@runsheet/i18n";
import { cn } from "@runsheet/ui/lib/utils";
import { mergeAttributes, Node } from "@tiptap/core";
import {
  type NodeViewProps,
  NodeViewWrapper,
  ReactNodeViewRenderer,
} from "@tiptap/react";
import { useState } from "react";
import { VARIABLE_PILL_STYLE } from "../../lib/editor-control-styles";
import type { VariableScopeGroup } from "../../registries/template-variable-catalog";
import { VariablePicker } from "../variable-picker";
import {
  FLOATING_PICKER_PANEL_CLASS,
  FloatingPopover,
} from "./floating-popover";
import { humanizeVariableKey } from "./variable-label";

/** Node options injected by `useSectionEditor` (node-views can't read app
 *  context); the catalog is already scoped to the template type's allow-list. */
export type SectionVariableOptions = {
  variableCatalog: VariableScopeGroup[];
  /**
   * Resolve a pill's display label from its `scope`/`key`. Defaults to humanizing
   * the key; the subject editor injects a catalog-aware resolver so its pills read
   * like the variable picker's labels (e.g. "Event name", not "Name").
   */
  resolveLabel?: (scope: string, key: string) => string;
  /**
   * When provided (the multi-line section editor), the swap catalog is owned by
   * the section BODY, not this node view: clicking an inline atom that isn't the
   * last node in a list item re-mounts the node view, which would tear down a
   * popover owned here before it's usable. The body opens + anchors a popover that
   * survives. The single-line subject editor omits this and uses the in-view
   * popover below (no lists, so no re-mount).
   */
  onPillMouseDown?: (pos: number) => void;
};

const PILL_CLASS =
  "mx-0.5 inline-flex select-none items-center rounded-sm border px-1 align-baseline font-medium font-mono text-[0.95em]";

/**
 * The section editor's inline variable token — a self-contained copy of the
 * domain `variable` node (same `scope`/`key` attrs and node name, so it round-
 * trips to the strict TemplateDocument). Clicking the pill while editing opens the
 * variable catalog so the author can swap it in place — either an in-view popover
 * (subject) or, when `onPillMouseDown` is set, a body-owned one (section).
 */
const SectionVariablePill = (props: NodeViewProps) => {
  const t = useTranslation();
  const key =
    typeof props.node.attrs.key === "string" ? props.node.attrs.key : "";
  const scope =
    typeof props.node.attrs.scope === "string" ? props.node.attrs.scope : "";
  const options = props.extension.options as SectionVariableOptions;
  const editable = props.editor.isEditable;
  const bodyOwnsPicker = typeof options.onPillMouseDown === "function";
  const [open, setOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null);
  const label =
    options.resolveLabel?.(scope, key) ||
    humanizeVariableKey(key) ||
    scope ||
    "Variable";

  if (!editable) {
    return (
      <NodeViewWrapper
        as="span"
        data-variable=""
        contentEditable={false}
        className={PILL_CLASS}
        style={VARIABLE_PILL_STYLE}
      >
        {label}
      </NodeViewWrapper>
    );
  }

  return (
    <NodeViewWrapper as="span" data-variable="" contentEditable={false}>
      <button
        type="button"
        ref={setAnchorEl}
        aria-haspopup="dialog"
        aria-expanded={bodyOwnsPicker ? undefined : open}
        className={cn(
          PILL_CLASS,
          "cursor-pointer transition hover:brightness-95",
        )}
        style={VARIABLE_PILL_STYLE}
        // preventDefault stops ProseMirror moving the caret into/around the atom.
        // When the body owns the catalog, report the click position; otherwise
        // toggle the in-view popover.
        onMouseDown={(event) => {
          event.preventDefault();
          if (bodyOwnsPicker) {
            const pos =
              typeof props.getPos === "function" ? props.getPos() : null;
            if (typeof pos === "number") options.onPillMouseDown?.(pos);
            return;
          }
          setOpen((value) => !value);
        }}
      >
        {label}
      </button>
      {bodyOwnsPicker ? null : (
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
              variableCatalog={options.variableCatalog}
              onSelect={(entry) =>
                props.updateAttributes({ scope: entry.scope, key: entry.key })
              }
              onClose={() => setOpen(false)}
            />
          </div>
        </FloatingPopover>
      )}
    </NodeViewWrapper>
  );
};

export const SectionVariableNode = Node.create<SectionVariableOptions>({
  name: "variable",
  group: "inline",
  inline: true,
  // Variables are inline atoms and intentionally do not support marks. Supporting
  // linked variables would require schema, serializer, and renderer changes.
  atom: true,
  selectable: true,

  addOptions() {
    return { variableCatalog: [] };
  },

  addAttributes() {
    return { scope: { default: "" }, key: { default: "" } };
  },

  parseHTML() {
    return [{ tag: "span[data-variable]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["span", mergeAttributes(HTMLAttributes, { "data-variable": "" })];
  },

  addNodeView() {
    return ReactNodeViewRenderer(SectionVariablePill);
  },
});
