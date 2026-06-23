import { useTranslation } from "@runsheet/i18n";
import { DragHandle as GripHandle } from "@runsheet/ui/components/layout/reorderable-list";
import type {
  DragHandleRule,
  NestedOptions,
} from "@tiptap/extension-drag-handle";
import { DragHandle } from "@tiptap/extension-drag-handle-react";
import type { Editor } from "@tiptap/react";
import { useRef } from "react";

/** The visibility-rule container node — the only nested container whose direct
 *  children get their own gutter handle (so blocks can be dragged out of / and
 *  reordered within it). Mirrors the Tiptap node name in `static-block-nodes`. */
const CONDITIONAL_CONTAINER = "conditional_content";
/** A rule deduction at/above the base score (1000) excludes a drag candidate. */
const EXCLUDE = 1000;

/**
 * Scope nested drag targeting to visibility rules only. The handle evaluates a
 * candidate at every depth and returns a score *deduction*; `EXCLUDE` removes a
 * candidate entirely. We keep the handle on:
 *  - every top-level block (depth ≤ 1), and
 *  - the DIRECT children of a `conditional_content` container,
 * and exclude every other nested block (callout bodies, list items, table
 * cells) so those keep dragging as a single unit — exactly as before this
 * container shipped.
 *
 * `allowedContainers` is deliberately NOT used: it gates a candidate on having
 * an allowed ANCESTOR, which excludes top-level blocks (whose only ancestor is
 * the doc) and so hides the handle everywhere.
 */
const conditionalChildrenOnly: DragHandleRule = {
  id: "templateConditionalChildrenOnly",
  evaluate: ({ depth, parent }) => {
    if (depth <= 1) return 0; // top-level block — always draggable
    if (parent?.type.name === CONDITIONAL_CONTAINER) return 0; // child of a rule
    return EXCLUDE; // any other nested block stays part of its parent
  },
};

/**
 * Stable, module-scoped nested config. The React `<DragHandle>` memoizes nested
 * options on `JSON.stringify(nested)`, which drops the rule's function — so this
 * object MUST be a stable reference that is structurally identical across
 * renders, never an inline literal.
 *
 * `edgeDetection: "none"` keeps a child's handle from flipping to its container
 * as the cursor moves left toward the gutter grip: an edge zone would penalise
 * the deeper child (deduction scales with depth) and re-target the container
 * mid-approach. The whole container stays movable via the selected-block "More
 * actions" menu (it is itself a top-level block).
 */
const NESTED_DRAG_OPTIONS: NestedOptions = {
  defaultRules: true,
  edgeDetection: "none",
  rules: [conditionalChildrenOnly],
};

type BlockDragHandleProps = {
  editor: Editor;
  /** Fired when a drag begins, so the caller can suppress the selection popover. */
  onDragStart?: () => void;
  /** Fired when a drag ends (drop or cancel). */
  onDragEnd?: () => void;
};

/**
 * Desktop block drag/select handle: the official `@tiptap/extension-drag-handle-react`
 * positioned in the document-card left gutter, rendering the shared `@runsheet/ui`
 * grip. Visible only while hovering a block. Clicking it selects that block;
 * dragging it reorders the block via a ProseMirror transaction (no `setContent`).
 * The drop-position line + valid landing spots come from the editor's
 * Dropcursor/Gapcursor extensions.
 *
 * Callers should NOT render this while a block config Dialog/Sheet is open (there
 * is no `locked` prop) and should gate it to desktop.
 */
export const BlockDragHandle = ({
  editor,
  onDragStart,
  onDragEnd,
}: BlockDragHandleProps) => {
  const t = useTranslation();
  // Track the block currently under the handle (from `onNodeChange`) so a plain
  // click can select it. `draggingRef` guards the click so a real drag (which
  // also ends on the grip) never doubles as a selection.
  const posRef = useRef<number | null>(null);
  const draggingRef = useRef(false);

  const selectHoveredBlock = () => {
    if (draggingRef.current) return;
    const pos = posRef.current;
    if (pos === null) return;
    editor.chain().focus().setNodeSelection(pos).run();
  };

  return (
    <DragHandle
      editor={editor}
      // No floating-ui offset: the grip anchors flush against the block's own
      // left edge so the cursor never crosses dead space to reach it (a gap lets
      // the plugin's `mouseleave` hide the handle, or the hovered target flips to
      // an ancestor, before you arrive). For blocks nested in a visibility rule,
      // that left edge is the container's left gutter (the body's `pl-*`), so the
      // grip sits cleanly inside the gutter rather than on the border.
      computePositionConfig={{ placement: "left-start" }}
      // Scoped nesting: top-level blocks + visibility-rule children get a handle
      // (drag in/out + reorder); every other container still drags as one unit.
      nested={NESTED_DRAG_OPTIONS}
      onNodeChange={({ pos }) => {
        posRef.current = pos;
      }}
      onElementDragStart={() => {
        draggingRef.current = true;
        onDragStart?.();
      }}
      onElementDragEnd={() => {
        draggingRef.current = false;
        onDragEnd?.();
      }}
    >
      {/* Pointer affordance: click selects the hovered block, drag reorders it.
          Keyboard selection/reorder lives on the block controls + context bar. */}
      <GripHandle
        aria-label={t("templates.editor.block.dragHandle")}
        tabIndex={-1}
        onClick={selectHoveredBlock}
      />
    </DragHandle>
  );
};
