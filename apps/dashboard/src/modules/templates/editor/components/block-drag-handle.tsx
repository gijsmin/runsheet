import { offset } from "@floating-ui/react-dom";
import { useTranslation } from "@runsheet/i18n";
import { DragHandle as GripHandle } from "@runsheet/ui/components/layout/reorderable-list";
import type {
  DragHandleRule,
  NestedOptions,
} from "@tiptap/extension-drag-handle";
import { DragHandle } from "@tiptap/extension-drag-handle-react";
import type { Editor } from "@tiptap/react";
import { useMemo } from "react";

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
 * Desktop block-reorder handle: the official `@tiptap/extension-drag-handle-react`
 * positioned in the document-card left gutter, rendering the shared `@runsheet/ui`
 * grip. Visible only while hovering a block; dragging it reorders the block via a
 * ProseMirror transaction (no `setContent`). The drop-position line + valid
 * landing spots come from the editor's Dropcursor/Gapcursor extensions.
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
  // Anchor every grip to the editor's left gutter, at the same x whether the
  // block is top-level or nested inside a visibility-rule container. floating-ui
  // places `left-start` against the block's OWN left edge — for a block indented
  // by the container's padding that edge sits on the tinted box's border, so the
  // grip looked misaligned. We offset by the block's indentation (`block.left -
  // gutter.left`, a viewport-pixel delta that is coordinate-system agnostic) so
  // the grip lands flush with the editor content edge for every block. Top-level
  // blocks have zero indentation, so their position is unchanged (no dead-gap).
  const computePositionConfig = useMemo(
    () => ({
      placement: "left-start" as const,
      middleware: [
        offset(({ elements }) => {
          const blockLeft = elements.reference.getBoundingClientRect().left;
          const gutterLeft = editor.view.dom.getBoundingClientRect().left;
          return { mainAxis: Math.max(0, blockLeft - gutterLeft) };
        }),
      ],
    }),
    [editor],
  );
  return (
    <DragHandle
      editor={editor}
      computePositionConfig={computePositionConfig}
      // Scoped nesting: top-level blocks + visibility-rule children get a handle
      // (drag in/out + reorder); every other container still drags as one unit.
      nested={NESTED_DRAG_OPTIONS}
      onElementDragStart={() => onDragStart?.()}
      onElementDragEnd={() => onDragEnd?.()}
    >
      {/* Pointer affordance only — keyboard reorder stays on the block controls
          (Move up / Move down) until the Phase 3 "More actions" menu lands. */}
      <GripHandle
        aria-label={t("templates.editor.block.dragHandle")}
        tabIndex={-1}
      />
    </DragHandle>
  );
};
