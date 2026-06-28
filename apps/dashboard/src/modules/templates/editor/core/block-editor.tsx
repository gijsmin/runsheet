import { useTranslation } from "@runsheet/i18n";
import { useIsMobile } from "@runsheet/ui/hooks/use-mobile";
import {
  getTemplateDefinition,
  type TemplateStyleConfiguration,
  type TemplateType,
} from "@runsheet/validation";
import type { ReactNode } from "react";
import { BlockCanvas } from "../components/block-canvas";
import { PropertiesPanel } from "../components/properties-panel";
import { blockCardGroup } from "../registries/block-card-registry";
import { useBlockDocument } from "../state/use-block-document";
import type { TemplateEditorCoreProps } from "./editor-state";

export type BlockEditorProps = TemplateEditorCoreProps & {
  onStyleChange: (style: TemplateStyleConfiguration) => void;
  typeValue: TemplateType;
  onTypeChange: (next: TemplateType) => void;
  typeLocked: boolean;
  header?: ReactNode;
  banner?: ReactNode;
  footer?: ReactNode;
  panelOpen?: boolean;
  onPanelOpenChange?: (open: boolean) => void;
};

/** Right panel: template styles by default, block settings when a block is selected. */
const RightPanel = ({
  selectedLabel,
  props,
}: {
  selectedLabel: string | null;
  props: BlockEditorProps;
}) => {
  const t = useTranslation();
  if (selectedLabel === null) {
    return (
      <PropertiesPanel
        style={props.styleConfiguration}
        onStyleChange={props.onStyleChange}
        typeValue={props.typeValue}
        onTypeChange={props.onTypeChange}
        typeLocked={props.typeLocked}
        onClose={() => props.onPanelOpenChange?.(false)}
        disabled={props.readOnly}
      />
    );
  }
  // Placeholder block-settings panel — the typed per-block panels land with the
  // briefing / email surfaces.
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0 border-border-1 border-b px-4 py-3">
        <span className="font-semibold text-sm text-text-1">
          {t("templates.editor.blockSettings")}
        </span>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        <p className="font-medium text-sm text-text-1">{selectedLabel}</p>
      </div>
    </div>
  );
};

/**
 * The typed block-card editor shell — the replacement for the single-Tiptap
 * canvas. Owns the block document store + selection, renders the system/editable
 * groups, and routes the right panel by selection. Preserves the
 * `TemplateEditor` prop contract so the templates form swaps to it in one line.
 */
export const BlockEditor = (props: BlockEditorProps) => {
  const t = useTranslation();
  const isMobile = useIsMobile();
  const doc = useBlockDocument({
    content: props.content,
    templateType: props.templateType,
    onChange: props.onDocChange,
  });

  const definition = getTemplateDefinition(props.templateType);
  const isEmail = definition.surface === "email";
  const systemBlocks = doc.blocks.filter(
    (block) => blockCardGroup(block.node.type) === "system",
  );
  const editableBlocks = doc.blocks.filter(
    (block) => blockCardGroup(block.node.type) === "editable",
  );

  const onReorderEditable = (orderedEditableIds: string[]) => {
    let cursor = 0;
    const fullOrder = doc.blocks.map((block) =>
      blockCardGroup(block.node.type) === "editable"
        ? (orderedEditableIds[cursor++] ?? block.id)
        : block.id,
    );
    doc.reorder(fullOrder);
  };

  // Placeholder insert — the type-aware add menu lands with the surfaces.
  const onAdd = () =>
    doc.insert({
      type: "section",
      attrs: { showTitle: false },
      content: [{ type: "paragraph" }],
    });

  const panelOpen = props.panelOpen ?? true;
  const selectedLabel =
    doc.selected === null
      ? null
      : doc.selected.node.type === "section"
        ? doc.selected.node.attrs.title?.trim() ||
          t("templates.editor.untitledSection")
        : t(`templates.blocks.${doc.selected.node.type}`);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {props.header}
      {props.banner}
      <div className="flex min-h-0 flex-1">
        <div className="flex min-h-0 flex-1 flex-col">
          {/** biome-ignore lint/a11y/useKeyWithClickEvents: background click only clears selection; every block is selectable via its own card. */}
          {/** biome-ignore lint/a11y/noStaticElementInteractions: background click only clears selection. */}
          <div
            className="min-h-0 flex-1 overflow-y-auto bg-muted/30"
            onClick={() => doc.select(null)}
          >
            <div className="mx-auto w-full max-w-2xl px-4 py-6">
              <BlockCanvas
                templateType={props.templateType}
                readOnly={props.readOnly}
                selectedId={doc.selectedId}
                variableCatalog={props.variableCatalog}
                placeholder={props.placeholder}
                resolveImageUrl={props.resolveImageUrl}
                onContentChange={doc.replace}
                systemBlocks={systemBlocks}
                editableBlocks={editableBlocks}
                editableGroupLabel={
                  isEmail
                    ? t("templates.editor.groups.editableBlocks")
                    : t("templates.editor.groups.editableSections")
                }
                addLabel={
                  isEmail
                    ? t("templates.editor.addBlock")
                    : t("templates.editor.addSection")
                }
                onSelect={doc.select}
                onMove={doc.move}
                onDuplicate={doc.duplicate}
                onRemove={doc.remove}
                onReorderEditable={onReorderEditable}
                onAdd={onAdd}
              />
            </div>
          </div>
          {props.footer}
        </div>
        {panelOpen && !isMobile ? (
          <aside className="hidden w-96 shrink-0 border-border-1 border-l lg:flex">
            <RightPanel selectedLabel={selectedLabel} props={props} />
          </aside>
        ) : null}
      </div>
    </div>
  );
};
