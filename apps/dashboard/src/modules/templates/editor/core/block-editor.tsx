import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { useIsMobile } from "@runsheet/ui/hooks/use-mobile";
import { cn } from "@runsheet/ui/lib/utils";
import { motion, useReducedMotion } from "@runsheet/ui/motion/react";
import {
  type BlockNode,
  type ConditionalAttrs,
  getBlockCategory,
  getTemplateDefinition,
  isBlockAllowedForType,
  resolveBlockCapabilities,
  type SectionNode,
  type TemplateStyleConfiguration,
  type TemplateType,
} from "@runsheet/validation";
import { EyeIcon, PencilIcon, PlusIcon } from "lucide-react";
import { type ReactNode, useState } from "react";
import { BlockCanvas } from "../components/block-canvas";
import { ConfigureVisibilityDialog } from "../components/configure-visibility-dialog";
import { DeferredWorksheetSurface } from "../components/deferred-worksheet-surface";
import { EmailSubjectCard } from "../components/email-subject-card";
import { MobileActionBar } from "../components/mobile/mobile-action-bar";
import {
  MobileEditorSheets,
  type MobileSheet,
} from "../components/mobile/mobile-editor-sheets";
import { ActionButtonPanel } from "../components/panels/action-button-panel";
import { ManagedBlockPanel } from "../components/panels/managed-block-panel";
import { SectionSettingsPanel } from "../components/panels/section-settings-panel";
import { PropertiesPanel } from "../components/properties-panel";
import { createSectionNode } from "../lib/section-node";
import { getGuestlistOptions } from "../lib/section-visibility";
import { getTemplateStyleVars } from "../lib/template-style";
import {
  blockLabelKey,
  blockTitleOverride,
} from "../registries/block-card-registry";
import type { ConditionSourceGroup } from "../registries/template-condition-catalog";
import type { EditorBlock } from "../state/editor-block";
import type { BlockDocumentApi } from "../state/use-block-document";
import { useBlockDocument } from "../state/use-block-document";
import type { TemplateEditorCoreProps } from "./editor-state";

export type BlockEditorProps = TemplateEditorCoreProps & {
  onStyleChange: (style: TemplateStyleConfiguration) => void;
  typeValue: TemplateType;
  onTypeChange: (next: TemplateType) => void;
  typeLocked: boolean;
  /** Guestlists referencing this template — shown in the styles panel meta block. */
  referencedCount?: number;
  /** ISO timestamp of the last server save — shown as "Last saved". */
  lastSavedAt?: string | null;
  /** Event monogram for the header logo tile (else a generic glyph). */
  eventInitials?: string | undefined;
  header?: ReactNode;
  banner?: ReactNode;
  footer?: ReactNode;
  /** True when the floating save bar is showing — adds just enough bottom
   *  padding to the canvas so the last card / + Add section clears the pill. */
  saveBarVisible?: boolean;
  panelOpen?: boolean;
  onPanelOpenChange?: (open: boolean) => void;
  /**
   * Desktop action-row right side (Preview as · Template styles · overflow),
   * composed by the templates module from form state. Mobile ignores this.
   */
  headerActions?: ReactNode;
  /** Email subject (the persisted `templates.subject` string), email types only. */
  subject?: string;
  onSubjectChange?: (value: string) => void;
  /** Render the mobile Edit · Preview · Add bar (mobile only; desktop ignores). */
  mobileActionBar?: boolean | undefined;
};

const RightPanel = ({
  selected,
  props,
  doc,
  guestlistOptions,
  onEditCustom,
}: {
  selected: EditorBlock | null;
  props: BlockEditorProps;
  doc: BlockDocumentApi;
  guestlistOptions: ConditionSourceGroup[];
  onEditCustom: () => void;
}) => {
  const t = useTranslation();
  const reduceMotion = useReducedMotion();

  // Each selection maps to one panel + a stable key; changing the key re-mounts
  // the motion wrapper so the new panel fades + settles in (a contextual swap).
  let key: string;
  let content: ReactNode;

  if (!selected) {
    key = "styles";
    content = (
      <PropertiesPanel
        style={props.styleConfiguration}
        onStyleChange={props.onStyleChange}
        typeValue={props.typeValue}
        onTypeChange={props.onTypeChange}
        typeLocked={props.typeLocked}
        referencedCount={props.referencedCount ?? 0}
        lastSavedAt={props.lastSavedAt ?? null}
        disabled={props.readOnly}
      />
    );
  } else {
    const node = selected.node;
    const capabilities = resolveBlockCapabilities(
      node.type,
      props.templateType,
    );
    const definition = getTemplateDefinition(props.templateType);

    if (node.type === "section") {
      key = `section:${selected.id}`;
      content = (
        <SectionSettingsPanel
          node={node}
          capabilities={capabilities}
          supportsVisibility={definition.supportsVisibilityRules}
          guestlistOptions={getGuestlistOptions(guestlistOptions)}
          conditionCatalog={guestlistOptions}
          readOnly={props.readOnly}
          onChange={(next: SectionNode) => doc.replace(selected.id, next)}
          onMove={(direction) => doc.move(selected.id, direction)}
          onDuplicate={() => doc.duplicate(selected.id)}
          onRemove={() => doc.remove(selected.id)}
          onEditCustom={onEditCustom}
        />
      );
    } else if (node.type === "email_button") {
      key = `button:${selected.id}`;
      content = (
        <ActionButtonPanel
          node={node}
          label={t(blockLabelKey(node.type))}
          accentDefault={props.styleConfiguration.accentColor}
          readOnly={props.readOnly}
          onChange={(next: BlockNode) => doc.replace(selected.id, next)}
        />
      );
    } else {
      const category = getBlockCategory(node.type);
      if (category === "system" || category === "hybrid") {
        key = `managed:${selected.id}`;
        content = (
          <ManagedBlockPanel
            node={node}
            label={blockTitleOverride(node) ?? t(blockLabelKey(node.type))}
            removable={capabilities.removable}
            movable={capabilities.movable}
            readOnly={props.readOnly}
            onChange={(next: BlockNode) => doc.replace(selected.id, next)}
            onMove={(direction) => doc.move(selected.id, direction)}
          />
        );
      } else {
        // Standalone editable blocks (divider / image / …) — minimal panel.
        key = `block:${selected.id}`;
        content = (
          <div className="flex h-full min-h-0 flex-col">
            <div className="shrink-0 border-border-1 border-b px-4 py-3">
              <span className="font-semibold text-sm text-text-1">
                {t(blockLabelKey(node.type))}
              </span>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-4">
              <p className="text-sm text-text-3">
                {t("templates.editor.blockSettings")}
              </p>
            </div>
          </div>
        );
      }
    }
  }

  return (
    <motion.div
      key={key}
      initial={reduceMotion ? false : { opacity: 0, x: 10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
      className="h-full w-full"
    >
      {content}
    </motion.div>
  );
};

/**
 * The typed block-card editor — the live template editor. Owns the block
 * document store + selection, renders the system/editable groups, routes the
 * right panel (desktop) or bottom sheets (mobile) by selection, and hosts the
 * custom-visibility dialog. Rich text is edited only inside the active section
 * body; there is no global toolbar.
 */
export const BlockEditor = (props: BlockEditorProps) => {
  const t = useTranslation();
  const isMobile = useIsMobile();
  const doc = useBlockDocument({
    content: props.content,
    templateType: props.templateType,
    onChange: props.onDocChange,
  });
  const [customVisibilityFor, setCustomVisibilityFor] = useState<string | null>(
    null,
  );
  const [mobileSheet, setMobileSheet] = useState<MobileSheet | null>(null);
  // Edit/Preview toggles a read-only canvas preview — it reuses the existing
  // read-only render path (hides handles, menus, add, inline editing); there is
  // no separate render pipeline. Permission read-only always wins.
  const [mode, setMode] = useState<"edit" | "preview">("edit");
  const canvasReadOnly = props.readOnly || mode === "preview";
  const enterPreview = () => {
    setMode("preview");
    doc.select(null);
  };

  // The mobile "…" opens a bottom sheet: sections get the actions sheet, the
  // confirmation button its settings sheet, system blocks their details sheet.
  const openActions = (id: string) => {
    const target = doc.blocks.find((block) => block.id === id);
    if (!target) return;
    const kind = target.node.type;
    setMobileSheet({
      type:
        kind === "section"
          ? "actions"
          : kind === "email_button"
            ? "button"
            : "managed",
      id,
    });
  };

  const definition = getTemplateDefinition(props.templateType);
  const isEmail = definition.surface === "email";
  // Partner-worksheet (order) templates have no authorable blocks yet — the
  // editor shows a friendly deferred state instead of a canvas.
  const isOrder = definition.context === "partner_order";
  // One continuous, drag-to-reorder list (v3): the required system cards (event
  // header, general information) and the editable sections / email body all live
  // in document order and reorder together — required cards are movable but not
  // removable. `+ Add section` inserts a fresh rich-text section directly (no add
  // menu) and selects it; only types that allow a section get the control.
  const canAddSection =
    !canvasReadOnly && isBlockAllowedForType("section", props.templateType);
  const addSection = () =>
    doc.insert(createSectionNode(t("templates.editor.newSectionTitle")));

  const panelOpen = props.panelOpen ?? true;
  const customSection =
    customVisibilityFor !== null
      ? (doc.blocks.find((block) => block.id === customVisibilityFor) ?? null)
      : null;
  const customNode =
    customSection?.node.type === "section" ? customSection.node : null;

  // The action row: Edit/Preview mode + Add section, then (desktop) the
  // form-supplied Preview-as / Template-styles / overflow actions. Rendered
  // inside the canvas column so the inspector panel rises full-height beside it.
  const actionBar = isMobile ? (
    props.mobileActionBar ? (
      <MobileActionBar
        addLabel={t("templates.editor.addSection")}
        mode={mode}
        onModeChange={(next) =>
          next === "preview" ? enterPreview() : setMode("edit")
        }
        onAdd={addSection}
        canAdd={canAddSection}
      />
    ) : null
  ) : (
    <div className="flex shrink-0 items-center gap-2 bg-canvas px-4 pb-3 md:px-6">
      <div className="inline-flex items-center rounded-md border border-border-2 bg-surface-3 p-0.5">
        <button
          type="button"
          aria-pressed={mode === "edit"}
          onClick={() => setMode("edit")}
          className={cn(
            "inline-flex items-center gap-1.5 rounded px-2.5 py-1 font-medium text-xs transition-colors",
            mode === "edit"
              ? "bg-surface text-text-1"
              : "text-text-2 hover:text-text-1",
          )}
        >
          <PencilIcon className="size-3.5" aria-hidden="true" />
          {t("templates.actions.edit")}
        </button>
        <button
          type="button"
          aria-pressed={mode === "preview"}
          onClick={enterPreview}
          className={cn(
            "inline-flex items-center gap-1.5 rounded px-2.5 py-1 font-medium text-xs transition-colors",
            mode === "preview"
              ? "bg-surface text-text-1"
              : "text-text-2 hover:text-text-1",
          )}
        >
          <EyeIcon className="size-3.5" aria-hidden="true" />
          {t("templates.actions.preview")}
        </button>
      </div>
      {canAddSection ? (
        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={addSection}
        >
          <PlusIcon className="size-4" data-icon="inline-start" />
          {t("templates.editor.addSection")}
        </Button>
      ) : null}
      {props.headerActions ? (
        <div className="ml-auto flex items-center gap-1">
          {props.headerActions}
        </div>
      ) : null}
    </div>
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {props.header}
      {props.banner}
      {isOrder ? (
        <DeferredWorksheetSurface type={props.templateType} />
      ) : (
        <>
          {/* Template style tokens wrap the action row, subject band, canvas and
              inspector together, so the subject's variable pills and the panel's
              variable chips tint with the same accent as the canvas. The action
              row + subject band are full-width ABOVE the canvas/inspector split
              (matching v3), so the inspector starts below the subject band. */}
          <div
            className="flex min-h-0 flex-1 flex-col"
            style={getTemplateStyleVars(props.styleConfiguration)}
          >
            {actionBar}
            {isEmail ? (
              <EmailSubjectCard
                value={props.subject ?? ""}
                onChange={props.onSubjectChange ?? (() => undefined)}
                variableCatalog={props.variableCatalog}
                readOnly={props.readOnly || !props.onSubjectChange}
              />
            ) : null}
            <div className="flex min-h-0 flex-1">
              <div className="relative flex min-h-0 flex-1 flex-col">
                {/** biome-ignore lint/a11y/useKeyWithClickEvents: background click only clears selection; every block is selectable via its own card. */}
                {/** biome-ignore lint/a11y/noStaticElementInteractions: background click only clears selection. */}
                <div
                  className="min-h-0 flex-1 overflow-y-auto transition-colors"
                  style={{
                    backgroundColor: "var(--tpl-page-bg)",
                    backgroundImage:
                      "radial-gradient(var(--border) 1px, transparent 1px)",
                    backgroundSize: "16px 16px",
                  }}
                  onClick={() => doc.select(null)}
                >
                  <div
                    className={cn(
                      "mx-auto w-full max-w-2xl space-y-6 px-4 pt-6",
                      // Clear the floating save pill only while it's shown; stays
                      // tight (pb-6) otherwise so a clean editor has no dead space.
                      props.saveBarVisible ? "pb-20" : "pb-6",
                    )}
                  >
                    <BlockCanvas
                      templateType={props.templateType}
                      readOnly={canvasReadOnly}
                      selectedId={doc.selectedId}
                      variableCatalog={props.variableCatalog}
                      guestlistOptions={getGuestlistOptions(
                        props.conditionCatalog,
                      )}
                      placeholder={props.placeholder}
                      resolveImageUrl={props.resolveImageUrl}
                      uploadHandler={props.uploadHandler}
                      accentDefault={props.styleConfiguration.accentColor}
                      eventInitials={props.eventInitials}
                      onContentChange={doc.replace}
                      blocks={doc.blocks}
                      addControl={
                        canAddSection ? (
                          <Button
                            type="button"
                            variant="outline"
                            className="w-full border-dashed"
                            onClick={(event) => {
                              // The canvas background clears selection on click;
                              // stop the bubble so the new section stays selected.
                              event.stopPropagation();
                              addSection();
                            }}
                          >
                            <PlusIcon
                              className="size-4"
                              data-icon="inline-start"
                            />
                            {t("templates.editor.addSection")}
                          </Button>
                        ) : undefined
                      }
                      onSelect={doc.select}
                      onMove={doc.move}
                      onDuplicate={doc.duplicate}
                      onRemove={doc.remove}
                      onReorder={doc.reorder}
                      onOpenActions={isMobile ? openActions : undefined}
                    />
                  </div>
                </div>
                {props.footer}
              </div>
              {panelOpen && !isMobile ? (
                <aside className="hidden w-96 shrink-0 border-border-1 border-l lg:flex">
                  <RightPanel
                    selected={doc.selected}
                    props={props}
                    doc={doc}
                    guestlistOptions={props.conditionCatalog}
                    onEditCustom={() => {
                      if (doc.selectedId)
                        setCustomVisibilityFor(doc.selectedId);
                    }}
                  />
                </aside>
              ) : null}
            </div>
          </div>
          {customNode ? (
            <ConfigureVisibilityDialog
              open
              sectionTitle={
                customNode.attrs.title?.trim() ||
                t("templates.editor.untitledSection")
              }
              value={customNode.attrs.visibility}
              conditionCatalog={props.conditionCatalog}
              onOpenChange={(open) => {
                if (!open) setCustomVisibilityFor(null);
              }}
              onSave={(visibility: ConditionalAttrs | undefined) => {
                if (customSection) {
                  doc.replace(customSection.id, {
                    ...customNode,
                    attrs: { ...customNode.attrs, visibility },
                  });
                }
                setCustomVisibilityFor(null);
              }}
            />
          ) : null}
          {isMobile ? (
            <MobileEditorSheets
              sheet={mobileSheet}
              onSheetChange={setMobileSheet}
              doc={doc}
              templateType={props.templateType}
              accentDefault={props.styleConfiguration.accentColor}
              guestlistOptions={getGuestlistOptions(props.conditionCatalog)}
              supportsVisibility={definition.supportsVisibilityRules}
              readOnly={props.readOnly}
              onOpenCustomVisibility={(id) => setCustomVisibilityFor(id)}
            />
          ) : null}
        </>
      )}
    </div>
  );
};
