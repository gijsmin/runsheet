import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  DragOverlay,
  type DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useTranslation } from "@runsheet/i18n";
import { Badge } from "@runsheet/ui/components/ui/badge";
import {
  type BlockNode,
  resolveBlockCapabilities,
  type TemplateType,
} from "@runsheet/validation";
import { GripVerticalIcon, SlidersHorizontalIcon } from "lucide-react";
import { type ReactNode, useState } from "react";
import type {
  AttendeeDetailsCustomFieldOption,
  TemplateMediaPreview,
  TemplateUploadHandler,
} from "../core/editor-state";
import { reorderBlockIdsForDrag } from "../lib/block-drag";
import {
  type Audience,
  audienceNames,
  guestlistDotColor,
  readAudience,
} from "../lib/section-visibility";
import {
  blockLabelKey,
  blockTitleOverride,
} from "../registries/block-card-registry";
import type { ConditionValueOption } from "../registries/template-condition-catalog";
import type { VariableScopeGroup } from "../registries/template-variable-catalog";
import type { EditorBlock } from "../state/editor-block";
import { BlockCardShell } from "./block-card-shell";
import { CardBody, type CardBodyContext } from "./cards/card-body";
import type { EventHeaderPreviewData } from "./cards/system-block-preview";

type CardHandlers = {
  templateType: TemplateType;
  readOnly: boolean;
  selectedId: string | null;
  variableCatalog: VariableScopeGroup[];
  attendeeDetailsCustomFields: AttendeeDetailsCustomFieldOption[];
  /** Guestlist id → name options, for the section visibility chip. */
  guestlistOptions: ConditionValueOption[];
  placeholder?: string | undefined;
  resolveImageUrl?: ((fileId: string) => string | undefined) | undefined;
  resolveMediaFile?:
    | ((fileId: string) => TemplateMediaPreview | undefined)
    | undefined;
  /** Uploads a picked file for inline section images. */
  uploadHandler?: TemplateUploadHandler | undefined;
  /** Template accent — the action-button preview fallback (mirrors the renderer). */
  accentDefault: string;
  /** Event data used by the event-header card preview. */
  eventHeaderPreview?: EventHeaderPreviewData | undefined;
  onSelect: (id: string) => void;
  onMove: (id: string, direction: "up" | "down") => void;
  onDuplicate: (id: string) => void;
  onRemove: (id: string) => void;
  onContentChange: (id: string, node: BlockNode) => void;
  /** Mobile only: open the block's actions/settings sheet (the card "…"). */
  onOpenActions?: ((id: string) => void) | undefined;
};

const useBlockLabel = () => {
  const t = useTranslation();
  return (node: BlockNode): string => {
    const override = blockTitleOverride(node);
    if (override) return override;
    return node.type === "section"
      ? t("templates.editor.untitledSection")
      : t(blockLabelKey(node.type));
  };
};

/** The card visibility chip: "Artists only" / "Artists + Crew" with the
 *  guestlist dot, or "Custom visibility" with a sliders icon. */
const VisibilityChip = ({
  audience,
  options,
}: {
  audience: Exclude<Audience, { kind: "everyone" }>;
  options: ConditionValueOption[];
}) => {
  const t = useTranslation();
  if (audience.kind === "custom") {
    return (
      <Badge variant="outline" className="shrink-0 gap-1 text-text-2">
        <SlidersHorizontalIcon className="size-3" aria-hidden="true" />
        {t("templates.editor.visibility.custom")}
      </Badge>
    );
  }
  const names = audienceNames(audience.ids, options);
  if (names.length === 0) return null;
  const label =
    names.length === 1
      ? t("templates.editor.visibility.onlySuffix", { name: names[0] ?? "" })
      : names.join(" + ");
  return (
    <Badge variant="outline" className="shrink-0 gap-1.5 text-text-2">
      <span
        className="size-2 rounded-full"
        style={{ backgroundColor: guestlistDotColor(audience.ids[0] ?? "") }}
        aria-hidden="true"
      />
      {label}
    </Badge>
  );
};

const cardBadge = (
  block: EditorBlock,
  options: ConditionValueOption[],
): ReactNode => {
  if (
    block.node.type === "section" &&
    block.node.attrs.visibility &&
    block.node.attrs.visibility.conditions.length > 0
  ) {
    const audience = readAudience(block.node.attrs.visibility);
    if (audience.kind === "everyone") return undefined;
    return <VisibilityChip audience={audience} options={options} />;
  }
  return undefined;
};

const cardCommon = (block: EditorBlock, handlers: CardHandlers) => {
  const capabilities = resolveBlockCapabilities(
    block.node.type,
    handlers.templateType,
  );
  const ctx: CardBodyContext = {
    selected: handlers.selectedId === block.id,
    readOnly: handlers.readOnly,
    contentEditable: capabilities.contentEditable,
    variableCatalog: handlers.variableCatalog,
    attendeeDetailsCustomFields: handlers.attendeeDetailsCustomFields,
    placeholder: handlers.placeholder,
    resolveImageUrl: handlers.resolveImageUrl,
    resolveMediaFile: handlers.resolveMediaFile,
    uploadHandler: handlers.uploadHandler,
    accentDefault: handlers.accentDefault,
    eventHeaderPreview: handlers.eventHeaderPreview,
    onContentChange: handlers.onContentChange,
  };
  return {
    selected: handlers.selectedId === block.id,
    readOnly: handlers.readOnly,
    capabilities,
    badge: cardBadge(block, handlers.guestlistOptions),
    onSelect: () => handlers.onSelect(block.id),
    onMove: (direction: "up" | "down") => handlers.onMove(block.id, direction),
    onDuplicate: () => handlers.onDuplicate(block.id),
    onRemove: () => handlers.onRemove(block.id),
    onOpenActions: handlers.onOpenActions
      ? () => handlers.onOpenActions?.(block.id)
      : undefined,
    children: <CardBody block={block} ctx={ctx} />,
  };
};

const SortableBlockCard = ({
  block,
  handlers,
  label,
}: {
  block: EditorBlock;
  handlers: CardHandlers;
  label: string;
}) => {
  const t = useTranslation();
  const common = cardCommon(block, handlers);
  const sectionNode = block.node.type === "section" ? block.node : null;
  const editableLabel =
    sectionNode && !handlers.readOnly
      ? {
          value: sectionNode.attrs.title ?? "",
          placeholder: t("templates.editor.untitledSection"),
          ariaLabel: t("templates.editor.section.sectionTitle"),
          onChange: (value: string) =>
            handlers.onContentChange(block.id, {
              ...sectionNode,
              attrs: {
                ...sectionNode.attrs,
                title: value || undefined,
              },
            }),
        }
      : undefined;
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: block.id,
    disabled: handlers.readOnly || !common.capabilities.movable,
  });
  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        // Hide the in-flow card while dragging: the lifted copy lives in the
        // DragOverlay, and this slot stays as a same-size placeholder gap.
        opacity: isDragging ? 0 : 1,
      }}
    >
      <BlockCardShell
        label={label}
        editableLabel={editableLabel}
        bare={block.node.type === "event_header"}
        dragHandle={
          common.capabilities.movable && !handlers.readOnly ? (
            <button
              type="button"
              aria-label={t("templates.editor.block.dragHandle")}
              className="cursor-grab touch-none rounded p-0.5 opacity-50 transition-opacity hover:opacity-100"
              onClick={(event) => event.stopPropagation()}
              {...attributes}
              {...listeners}
            >
              <GripVerticalIcon className="size-4" aria-hidden="true" />
            </button>
          ) : undefined
        }
        {...common}
      />
    </div>
  );
};

/**
 * The lifted card shown in the {@link DragOverlay} while reordering. Rendered
 * read-only and unselected so it is a static snapshot (never a second live
 * editor) and dnd-kit sizes it to the dragged card's own measured box — so a
 * tall card dragged over a short one keeps its height instead of compressing.
 */
const DragPreviewCard = ({
  block,
  handlers,
  label,
}: {
  block: EditorBlock;
  handlers: CardHandlers;
  label: string;
}) => {
  const common = cardCommon(block, {
    ...handlers,
    readOnly: true,
    selectedId: null,
  });
  return (
    <div
      className="cursor-grabbing shadow-xl"
      style={{ borderRadius: "var(--tpl-card-radius)" }}
    >
      <BlockCardShell
        label={label}
        bare={block.node.type === "event_header"}
        dragHandle={
          <span className="p-0.5 text-text-2">
            <GripVerticalIcon className="size-4" aria-hidden="true" />
          </span>
        }
        {...common}
      />
    </div>
  );
};

export type BlockCanvasProps = CardHandlers & {
  /** All top-level blocks in document order (system + editable). */
  blocks: EditorBlock[];
  /** The `+ Add section` control, rendered below the cards. */
  addControl?: ReactNode;
  onReorder: (orderedIds: string[]) => void;
};

/**
 * The block-card canvas: every top-level card in one continuous, drag-to-reorder
 * list (dnd-kit) — no group labels (v3). Cards show a drag handle when their
 * capabilities allow it; pinned system cards stay non-removable and anchored.
 * The `+ Add section` control sits below. Each card renders a kind-specific
 * body; section bodies host the per-section rich-text editor when selected.
 */
export const BlockCanvas = (props: BlockCanvasProps) => {
  const label = useBlockLabel();
  const [activeId, setActiveId] = useState<string | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
  );
  const handlers: CardHandlers = props;
  const ids = props.blocks.map((block) => block.id);
  const activeBlock = activeId
    ? (props.blocks.find((block) => block.id === activeId) ?? null)
    : null;

  const onDragStart = (event: DragStartEvent) => {
    setActiveId(String(event.active.id));
  };

  const onDragEnd = (event: DragEndEvent) => {
    setActiveId(null);
    const { active, over } = event;
    const next = reorderBlockIdsForDrag(
      ids,
      String(active.id),
      over ? String(over.id) : null,
    );
    if (next) props.onReorder(next);
  };

  return (
    <div className="flex flex-col gap-4">
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
        onDragCancel={() => setActiveId(null)}
      >
        <SortableContext items={ids} strategy={verticalListSortingStrategy}>
          {props.blocks.map((block) => (
            <SortableBlockCard
              key={block.id}
              block={block}
              handlers={handlers}
              label={label(block.node)}
            />
          ))}
        </SortableContext>
        <DragOverlay>
          {activeBlock ? (
            <DragPreviewCard
              block={activeBlock}
              handlers={handlers}
              label={label(activeBlock.node)}
            />
          ) : null}
        </DragOverlay>
      </DndContext>
      {props.readOnly ? null : props.addControl}
    </div>
  );
};
