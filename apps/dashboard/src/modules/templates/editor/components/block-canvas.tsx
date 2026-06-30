import {
  closestCenter,
  DndContext,
  type DragEndEvent,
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
import type { ReactNode } from "react";
import type { TemplateUploadHandler } from "../core/editor-state";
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
import { managedCardSubtitleKey } from "./cards/managed-placeholder";

type CardHandlers = {
  templateType: TemplateType;
  readOnly: boolean;
  selectedId: string | null;
  variableCatalog: VariableScopeGroup[];
  /** Guestlist id → name options, for the section visibility chip. */
  guestlistOptions: ConditionValueOption[];
  placeholder?: string | undefined;
  resolveImageUrl?: ((fileId: string) => string | undefined) | undefined;
  /** Uploads a picked file for inline section images. */
  uploadHandler?: TemplateUploadHandler | undefined;
  /** Template accent — the action-button preview fallback (mirrors the renderer). */
  accentDefault: string;
  /** Event monogram for the header logo tile (else a generic glyph). */
  eventInitials?: string | undefined;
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

/** The card subtitle for a required system block (else none). */
const useBlockDescription = () => {
  const t = useTranslation();
  return (node: BlockNode): string | undefined => {
    const key = managedCardSubtitleKey(node.type);
    return key ? t(key) : undefined;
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
  const ctx: CardBodyContext = {
    selected: handlers.selectedId === block.id,
    readOnly: handlers.readOnly,
    variableCatalog: handlers.variableCatalog,
    placeholder: handlers.placeholder,
    resolveImageUrl: handlers.resolveImageUrl,
    uploadHandler: handlers.uploadHandler,
    accentDefault: handlers.accentDefault,
    eventInitials: handlers.eventInitials,
    onContentChange: handlers.onContentChange,
  };
  return {
    selected: handlers.selectedId === block.id,
    readOnly: handlers.readOnly,
    capabilities: resolveBlockCapabilities(
      block.node.type,
      handlers.templateType,
    ),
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
  description,
}: {
  block: EditorBlock;
  handlers: CardHandlers;
  label: string;
  description?: string | undefined;
}) => {
  const t = useTranslation();
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: block.id, disabled: handlers.readOnly });
  const common = cardCommon(block, handlers);
  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
      }}
    >
      <BlockCardShell
        label={label}
        description={description}
        dragHandle={
          common.capabilities.movable && !handlers.readOnly ? (
            <button
              type="button"
              aria-label={t("templates.editor.block.dragHandle")}
              className="cursor-grab touch-none rounded p-0.5 text-text-4 transition-colors hover:text-text-2"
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

export type BlockCanvasProps = CardHandlers & {
  /** All top-level blocks in document order (system + editable). */
  blocks: EditorBlock[];
  /** The `+ Add section` control, rendered below the cards. */
  addControl?: ReactNode;
  onReorder: (orderedIds: string[]) => void;
};

/**
 * The block-card canvas: every top-level card in one continuous, drag-to-reorder
 * list (dnd-kit) — no group labels (v3). Required system cards (event header,
 * general information) are movable like the rest (each shows a drag handle when
 * its capabilities allow it) but stay non-removable; the `+ Add section` control
 * sits below. Each card renders a kind-specific body; section bodies host the
 * per-section rich-text editor when selected.
 */
export const BlockCanvas = (props: BlockCanvasProps) => {
  const label = useBlockLabel();
  const description = useBlockDescription();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
  );
  const handlers: CardHandlers = props;
  const ids = props.blocks.map((block) => block.id);

  const onDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const from = ids.indexOf(String(active.id));
    const to = ids.indexOf(String(over.id));
    if (from === -1 || to === -1) return;
    const next = ids.slice();
    const [moved] = next.splice(from, 1);
    if (moved) next.splice(to, 0, moved);
    props.onReorder(next);
  };

  return (
    <div className="space-y-3">
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={onDragEnd}
      >
        <SortableContext items={ids} strategy={verticalListSortingStrategy}>
          {props.blocks.map((block) => (
            <SortableBlockCard
              key={block.id}
              block={block}
              handlers={handlers}
              label={label(block.node)}
              description={description(block.node)}
            />
          ))}
        </SortableContext>
      </DndContext>
      {props.readOnly ? null : props.addControl}
    </div>
  );
};
