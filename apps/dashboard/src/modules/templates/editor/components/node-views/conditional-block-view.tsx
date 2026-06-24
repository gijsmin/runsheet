import { cn } from "@runsheet/ui/lib/utils";
import {
  NodeViewContent,
  type NodeViewProps,
  NodeViewWrapper,
} from "@tiptap/react";
import { EyeIcon, SettingsIcon, SplitIcon } from "lucide-react";
import { useTemplatesEditorContext } from "../../core/editor-context";

/**
 * A tinted container that wraps ordinary blocks and governs whether they show at
 * render time. The header (label + a summary of when it shows + Configure) is
 * authoring-only chrome — the final render shows/hides the children, never the
 * wrapper. The body is fully editable; blocks can be typed, inserted, or dragged
 * in/out. Configuring the actual rules opens the condition builder.
 */
export const ConditionalBlockView = ({
  node,
  selected,
  editor,
  getPos,
}: NodeViewProps) => {
  const {
    resolveBlockLabel,
    resolveConditionSummary,
    badges,
    readOnly,
    onConfigureBlock,
  } = useTemplatesEditorContext();
  const conditions = Array.isArray(node.attrs.conditions)
    ? node.attrs.conditions
    : [];
  const summary = resolveConditionSummary(conditions, node.attrs.logic);

  const configure = () => {
    const pos = getPos();
    if (typeof pos === "number")
      editor.chain().focus().setNodeSelection(pos).run();
    onConfigureBlock();
  };

  return (
    <NodeViewWrapper
      className={cn(
        "my-3 overflow-hidden rounded-xl border border-dashed",
        selected && "ring-2 ring-ring/40",
      )}
      style={{
        borderColor: "var(--tpl-token-border)",
        backgroundColor: "var(--tpl-token-bg)",
      }}
    >
      <div
        className="flex flex-wrap items-center gap-2 border-b border-dashed py-2 pr-3 pl-7"
        style={{ borderColor: "var(--tpl-token-border)" }}
        contentEditable={false}
      >
        <span
          className="grid size-6 shrink-0 place-items-center rounded-md"
          style={{
            backgroundColor: "var(--tpl-content-bg)",
            color: "var(--tpl-muted)",
          }}
          aria-hidden="true"
        >
          <SplitIcon className="size-3.5" />
        </span>
        <span
          className="font-semibold text-sm"
          style={{ color: "var(--tpl-text)" }}
        >
          {resolveBlockLabel("conditional_content")}
        </span>
        <span
          className="inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-medium text-xxs"
          style={{
            borderColor: "var(--tpl-token-border)",
            color: "var(--tpl-muted)",
            backgroundColor: "var(--tpl-content-bg)",
          }}
        >
          <EyeIcon className="size-3" aria-hidden="true" />
          {summary}
        </span>
        {readOnly ? null : (
          <button
            type="button"
            onClick={configure}
            className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-md border border-border-2 bg-surface px-2 py-1 font-medium text-text-2 text-xs transition-colors hover:bg-surface-2 hover:text-foreground"
          >
            <SettingsIcon className="size-3.5" aria-hidden="true" />
            {badges.configure}
          </button>
        )}
      </div>
      {/* Wide left gutter: nested-block drag handles anchor flush against this
          content, so the grip sits inside the rule's gutter (reachable) instead
          of straddling the border. */}
      <div className="py-1.5 pr-3 pl-7">
        <NodeViewContent />
      </div>
    </NodeViewWrapper>
  );
};
