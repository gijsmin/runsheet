import { cn } from "@runsheet/ui/lib/utils";
import { type NodeViewProps, NodeViewWrapper } from "@tiptap/react";
import { BracesIcon } from "lucide-react";
import { useTemplatesEditorContext } from "../../core/editor-context";
import { str } from "../../lib/node-attrs";

/**
 * Inline variable token. A neutral light-grey pill with a subtle border and a
 * leading `{ }` glyph so it clearly reads as a variable, while still inheriting
 * the surrounding text metrics (size / weight / line-height / colour) — the icon
 * is sized in `em` so it scales with the text. It stays compact and baseline-
 * aligned in paragraphs, headings, bold runs, and callouts and never uses the
 * template accent. Unresolved tokens read muted with a dashed border.
 */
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
        "mx-0.5 inline-flex select-none items-center gap-1 rounded-sm border px-1 align-baseline",
        selected && "ring-2 ring-ring/50",
        label ? "border-solid" : "border-dashed text-[color:var(--tpl-muted)]",
      )}
      style={{
        backgroundColor: "var(--tpl-token-bg)",
        borderColor: "var(--tpl-token-border)",
      }}
      contentEditable={false}
    >
      <BracesIcon
        className="size-[0.9em] shrink-0 text-primary"
        aria-hidden="true"
      />
      {label ?? (`${scope}.${key}` || "Unknown variable")}
    </NodeViewWrapper>
  );
};
