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
  getBlockCategory,
  resolveBlockCapabilities,
  type TemplateType,
} from "@runsheet/validation";
import { EyeIcon, GripVerticalIcon } from "lucide-react";
import type { ReactNode } from "react";
import {
  blockLabelKey,
  blockTitleOverride,
} from "../registries/block-card-registry";
import { iconForKind } from "../registries/template-block-registry";
import type { VariableScopeGroup } from "../registries/template-variable-catalog";
import type { EditorBlock } from "../state/editor-block";
import { BlockCardShell } from "./block-card-shell";
import { CardBody, type CardBodyContext } from "./cards/card-body";

type CardHandlers = {
  templateType: TemplateType;
  readOnly: boolean;
  selectedId: string | null;
  variableCatalog: VariableScopeGroup[];
  placeholder?: string | undefined;
  resolveImageUrl?: ((fileId: string) => string | undefined) | undefined;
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

const ManagedBadge = () => {
  const t = useTranslation();
  return (
    <Badge variant="secondary" className="shrink-0">
      {t("templates.editor.managedByRunsheet")}
    </Badge>
  );
};

const RequestActionBadge = () => {
  const t = useTranslation();
  return (
    <Badge
      variant="outline"
      className="shrink-0 gap-1 border-brand/20 bg-brand-soft text-brand-soft-fg"
    >
      {t("templates.editor.requestAction")}
    </Badge>
  );
};

const VisibilityChip = () => {
  const t = useTranslation();
  return (
    <Badge variant="outline" className="shrink-0 gap-1 text-text-3">
      <EyeIcon className="size-3" aria-hidden="true" />
      {t("templates.editor.block.shownToCustom")}
    </Badge>
  );
};

const cardBadge = (block: EditorBlock): ReactNode => {
  if (block.node.type === "email_button") return <RequestActionBadge />;
  const category = getBlockCategory(block.node.type);
  if (category === "system" || category === "hybrid") return <ManagedBadge />;
  if (
    block.node.type === "section" &&
    block.node.attrs.visibility &&
    block.node.attrs.visibility.conditions.length > 0
  ) {
    return <VisibilityChip />;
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
    onContentChange: handlers.onContentChange,
  };
  const Icon = iconForKind(block.node.type);
  return {
    selected: handlers.selectedId === block.id,
    readOnly: handlers.readOnly,
    capabilities: resolveBlockCapabilities(
      block.node.type,
      handlers.templateType,
    ),
    icon: <Icon className="size-4" aria-hidden="true" />,
    badge: cardBadge(block),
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

const StaticBlockCard = ({
  block,
  handlers,
  label,
}: {
  block: EditorBlock;
  handlers: CardHandlers;
  label: string;
}) => <BlockCardShell label={label} {...cardCommon(block, handlers)} />;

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

const CanvasGroup = ({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string | undefined;
  children: ReactNode;
}) => (
  <section className="space-y-2">
    <div className="flex items-center gap-2 px-1">
      <span className="font-medium text-[11px] text-text-4 uppercase tracking-wide">
        {label}
      </span>
      {hint ? (
        <span className="text-[11px] text-text-4 normal-case">· {hint}</span>
      ) : null}
    </div>
    <div className="space-y-2">{children}</div>
  </section>
);

export type BlockCanvasProps = CardHandlers & {
  systemBlocks: EditorBlock[];
  editableBlocks: EditorBlock[];
  editableGroupLabel: string;
  addLabel: string;
  /** The type-aware add control (rendered below the editable group). */
  addMenu?: ReactNode;
  onReorderEditable: (orderedIds: string[]) => void;
};

/**
 * The block-card canvas: a "System · required" group (system + hybrid, not
 * reorderable) and an editable group (drag-to-reorder via dnd-kit). Each card
 * renders a kind-specific body; section bodies host the per-section rich-text
 * editor when selected.
 */
export const BlockCanvas = (props: BlockCanvasProps) => {
  const t = useTranslation();
  const label = useBlockLabel();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
  );
  const handlers: CardHandlers = props;
  const editableIds = props.editableBlocks.map((block) => block.id);

  const onDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const from = editableIds.indexOf(String(active.id));
    const to = editableIds.indexOf(String(over.id));
    if (from === -1 || to === -1) return;
    const next = editableIds.slice();
    const [moved] = next.splice(from, 1);
    if (moved) next.splice(to, 0, moved);
    props.onReorderEditable(next);
  };

  return (
    <div className="space-y-6">
      {props.systemBlocks.length > 0 ? (
        <CanvasGroup label={t("templates.editor.groups.systemRequired")}>
          {props.systemBlocks.map((block) => (
            <StaticBlockCard
              key={block.id}
              block={block}
              handlers={handlers}
              label={label(block.node)}
            />
          ))}
        </CanvasGroup>
      ) : null}

      <CanvasGroup
        label={props.editableGroupLabel}
        hint={
          props.readOnly
            ? undefined
            : t("templates.editor.groups.dragToReorder")
        }
      >
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={onDragEnd}
        >
          <SortableContext
            items={editableIds}
            strategy={verticalListSortingStrategy}
          >
            {props.editableBlocks.map((block) => (
              <SortableBlockCard
                key={block.id}
                block={block}
                handlers={handlers}
                label={label(block.node)}
              />
            ))}
          </SortableContext>
        </DndContext>
        {props.readOnly ? null : props.addMenu}
      </CanvasGroup>
    </div>
  );
};
