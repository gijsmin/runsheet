import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { SegmentedControl } from "@runsheet/ui/components/forms/segmented-control";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@runsheet/ui/components/ui/sheet";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@runsheet/ui/components/ui/tooltip";
import { useIsMobile } from "@runsheet/ui/hooks/use-mobile";
import { cn } from "@runsheet/ui/lib/utils";
import { AnimatePresence, motion } from "@runsheet/ui/motion/react";
import type {
  Condition,
  TemplateStyleConfiguration,
  TemplateType,
} from "@runsheet/validation";
import { EditorContent } from "@tiptap/react";
import {
  EyeIcon,
  MonitorIcon,
  PencilIcon,
  SlidersHorizontalIcon,
  SmartphoneIcon,
  TabletIcon,
} from "lucide-react";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { BlockConfigSurface } from "../components/block-config-surface";
import { BlockContextBar } from "../components/block-context-bar";
// TEMPORARY — Phase 1 drag-handle spike (desktop-only; remove/replace in Phase 2).
import { BlockDragHandle } from "../components/block-drag-handle";
import { BlockFloatingToolbar } from "../components/block-floating-toolbar";
import { ConfigureVisibilityRuleDialog } from "../components/configure-visibility-rule-dialog";
import { EditorToolbar } from "../components/editor-toolbar";
import { PropertiesPanel } from "../components/properties-panel";
import { isConfigurableSelection } from "../lib/block-classification";
import { summarizeConditions } from "../lib/condition-summary";
import {
  getTemplatePaddingClass,
  getTemplateStyleVars,
} from "../lib/template-style";
import { resolveVariableLabel } from "../registries/template-variable-catalog";
import { TemplatesEditorProvider } from "./editor-context";
import type { SelectedBlock, TemplateEditorCoreProps } from "./editor-state";
import { useTemplateEditor } from "./use-template-editor";

export type TemplateEditorProps = TemplateEditorCoreProps & {
  onStyleChange: (style: TemplateStyleConfiguration) => void;
  /** Editable template type (rendered in the properties panel). */
  typeValue: TemplateType;
  onTypeChange: (next: TemplateType) => void;
  typeLocked: boolean;
  /**
   * Page chrome rendered inside the editor's left column so the properties
   * panel can span the full editor height to its right. `banner` sits between
   * the header and the toolbar (e.g. an error alert); `footer` is the save bar.
   */
  header?: ReactNode;
  banner?: ReactNode;
  footer?: ReactNode;
  /**
   * Desktop properties-panel visibility (controllable). The page top bar
   * toggles it; the panel's close button collapses it. Uncontrolled and open
   * when omitted — e.g. in Storybook.
   */
  panelOpen?: boolean;
  onPanelOpenChange?: (open: boolean) => void;
};

/**
 * Typography/spacing for the content prose. Colors come from the live style
 * configuration: the content card sets `color: var(--tpl-text)` so headings and
 * paragraphs inherit it, and links pick up the template accent. The last block
 * renders the empty-canvas placeholder written by the Tiptap Placeholder mark.
 */
const CANVAS_CONTENT_CLASS = cn(
  "text-sm leading-6",
  "[&_.ProseMirror]:min-h-[320px] [&_.ProseMirror]:outline-none",
  "[&_h2]:mt-4 [&_h2]:mb-2 [&_h2]:font-semibold [&_h2]:text-xl",
  "[&_h3]:mt-3 [&_h3]:mb-1.5 [&_h3]:font-semibold [&_h3]:text-base",
  "[&_p]:my-2",
  "[&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-6",
  "[&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-6",
  "[&_a]:text-[color:var(--tpl-accent)] [&_a]:underline",
  "[&_.is-editor-empty:first-child]:before:pointer-events-none [&_.is-editor-empty:first-child]:before:float-left [&_.is-editor-empty:first-child]:before:h-0 [&_.is-editor-empty:first-child]:before:text-[color:var(--tpl-muted)] [&_.is-editor-empty:first-child]:before:[content:attr(data-placeholder)]",
);

const COLUMN_LABEL_KEY: Record<string, TranslationKey> = {
  name: "templates.editor.blockConfig.columnName",
  email: "templates.editor.blockConfig.columnEmail",
  company: "templates.editor.blockConfig.columnCompany",
  status: "templates.editor.blockConfig.columnStatus",
};

const PREVIEW_WIDTH = { mobile: 390, tablet: 768 } as const;
/** Desktop properties-panel width, animated between open and collapsed. */
const DESKTOP_PANEL_WIDTH = 384;
type PreviewDevice = "mobile" | "tablet" | "desktop";
const DEVICE_ICON = {
  mobile: SmartphoneIcon,
  tablet: TabletIcon,
  desktop: MonitorIcon,
} as const;

/**
 * Config-driven editor surface: toolbar + canvas bar + centered document card +
 * properties panel (desktop side panel / mobile bottom sheet). The canvas root
 * publishes the live `--tpl-*` style variables so the card and node-views
 * preview the saved configuration. No GraphQL, route, or mutation imports.
 */
export const TemplateEditor = (props: TemplateEditorProps) => {
  const t = useTranslation();
  const isMobile = useIsMobile();
  const [selected, setSelected] = useState<SelectedBlock | null>(null);
  const [propertiesOpen, setPropertiesOpen] = useState(false);
  // Contextual block UI: `contextOpen` drives the desktop popover / mobile bar;
  // `configureOpen` drives the full configuration Dialog/Sheet. They are
  // mutually exclusive in the render (the surface supersedes the popover/bar).
  const [contextOpen, setContextOpen] = useState(false);
  const [configureOpen, setConfigureOpen] = useState(false);
  // True while a block is being drag-reordered, so the selection popover stays
  // suppressed (the drag handle selects the dragged node mid-drag).
  const [isDragging, setIsDragging] = useState(false);
  const lastConfigurablePosRef = useRef<number | null>(null);
  const [device, setDevice] = useState<PreviewDevice>("desktop");
  const [internalPanelOpen, setInternalPanelOpen] = useState(true);
  const panelOpen = props.panelOpen ?? internalPanelOpen;
  const { onPanelOpenChange } = props;
  const setPanelOpen = useCallback(
    (open: boolean) => {
      setInternalPanelOpen(open);
      onPanelOpenChange?.(open);
    },
    [onPanelOpenChange],
  );

  const editor = useTemplateEditor({
    ...props,
    onSelectionChange: (next) => {
      setSelected(next);
      props.onSelectionChange?.(next);
    },
  });

  const selectedPos = selected?.pos ?? null;

  // Open the contextual popover/bar when the selection moves to a *new*
  // configurable block. For the same block it leaves `contextOpen` untouched, so
  // a dismiss sticks (e.g. while typing in a callout) until another block is
  // selected. Non-configurable selections (plain text) close it.
  useEffect(() => {
    if (!isConfigurableSelection(selected)) {
      lastConfigurablePosRef.current = null;
      setContextOpen(false);
      return;
    }
    const pos = selected?.pos ?? null;
    if (pos !== lastConfigurablePosRef.current) {
      lastConfigurablePosRef.current = pos;
      setContextOpen(true);
    }
  }, [selected]);

  /** Resolves the selected block's DOM node so the popover can anchor to it. */
  const blockAnchor = useMemo(() => {
    if (!editor || selectedPos === null) return null;
    return (): Element | null => {
      const dom = editor.view.nodeDOM(selectedPos);
      return dom instanceof HTMLElement ? dom : null;
    };
  }, [editor, selectedPos]);

  const openConfigure = useCallback(() => setConfigureOpen(true), []);
  const dismissContext = useCallback(
    (reason?: string) => {
      setContextOpen(false);
      // Escape returns focus to the editor; outside-press leaves focus where the
      // user clicked (e.g. the styles panel) so we don't yank it back.
      if (reason === "escape-key") editor?.commands.focus();
    },
    [editor],
  );
  // Mobile bar close = explicit deselect: collapse to a text cursor just after
  // the block so the outline clears and the bar hides (effect sees plain text).
  const deselectBlock = useCallback(() => {
    setContextOpen(false);
    if (!editor || selected === null) return;
    const node = editor.state.doc.nodeAt(selected.pos);
    const after = selected.pos + (node?.nodeSize ?? 1);
    editor
      .chain()
      .focus()
      .setTextSelection(Math.min(after, editor.state.doc.content.size))
      .run();
  }, [editor, selected]);

  const contextValue = useMemo(
    () => ({
      resolveVariableLabel: (scope: string, key: string) =>
        resolveVariableLabel(props.variableCatalog, scope, key),
      resolveBlockLabel: (kind: string) =>
        t(`templates.blocks.${kind}` as TranslationKey),
      resolveColumnLabel: (column: string) =>
        t(COLUMN_LABEL_KEY[column] ?? "templates.editor.blockConfig.columns"),
      resolveConditionSummary: (conditions: unknown[], logic: unknown) =>
        summarizeConditions(
          Array.isArray(conditions) ? (conditions as Condition[]) : [],
          logic === "any" ? "any" : "all",
          props.conditionCatalog,
          {
            alwaysShown: t("templates.editor.block.alwaysShown"),
            joinAll: t("templates.conditions.joinAll"),
            joinAny: t("templates.conditions.joinAny"),
            missingValue: t("templates.conditions.missingValue"),
          },
        ),
      badges: {
        requiresRendering: t("templates.editor.insert.badgeRender"),
        placeholderOnly: t("templates.editor.block.placeholderOnly"),
        attendeeTableSummary: t(
          "templates.editor.blockConfig.attendeeTableSummary",
        ),
        resolvesAtRenderTime: t("templates.editor.block.resolvesAtRenderTime"),
        guestlistSource: t("templates.scopes.guestlist"),
        sampleData: t("templates.editor.sample.sampleData"),
        previewOnly: t("templates.editor.sample.previewOnly"),
        configure: t("templates.editor.block.configure"),
        imagePlaceholder: t("templates.editor.media.imagePlaceholder"),
        fileDownloadPlaceholder: t(
          "templates.editor.media.fileDownloadPlaceholder",
        ),
        mapLinkPlaceholder: t("templates.editor.media.mapLinkPlaceholder"),
      },
      formatRowsCount: (shown: number, total: number) =>
        t("templates.editor.sample.rowsCount", { shown, total }),
      formatMoreRows: (count: number) =>
        t("templates.editor.sample.moreRows", { count }),
      onConfigureBlock: openConfigure,
      readOnly: props.readOnly,
    }),
    [
      props.variableCatalog,
      props.conditionCatalog,
      props.readOnly,
      t,
      openConfigure,
    ],
  );

  if (!editor) return null;

  const previewWidthPx =
    device === "desktop"
      ? props.styleConfiguration.contentWidth
      : PREVIEW_WIDTH[device];

  const propertiesPanel = (
    <PropertiesPanel
      style={props.styleConfiguration}
      onStyleChange={props.onStyleChange}
      typeValue={props.typeValue}
      onTypeChange={props.onTypeChange}
      typeLocked={props.typeLocked}
      onClose={
        isMobile ? () => setPropertiesOpen(false) : () => setPanelOpen(false)
      }
      disabled={props.readOnly}
    />
  );

  return (
    <TemplatesEditorProvider value={contextValue}>
      <div className="flex h-full min-h-0">
        <div className="flex min-h-0 flex-1 flex-col">
          {props.header}
          {props.banner}
          <EditorToolbar
            editor={editor}
            variableCatalog={props.variableCatalog}
            blockRegistry={props.blockRegistry}
            uploadHandler={props.uploadHandler}
            disabled={props.readOnly}
          />

          {isMobile && contextOpen && !configureOpen && selected ? (
            <BlockContextBar
              editor={editor}
              selected={selected}
              variableCatalog={props.variableCatalog}
              onConfigure={openConfigure}
              onDismiss={deselectBlock}
              disabled={props.readOnly}
            />
          ) : null}

          <div className="flex shrink-0 items-center justify-between gap-2 border-border-1 border-b bg-surface px-3 py-1.5 md:px-4">
            <SegmentedControl
              size="sm"
              ariaLabel={t("templates.editor.canvasBar.edit")}
              value="edit"
              onValueChange={() => {}}
              options={[
                {
                  value: "edit",
                  label: t("templates.editor.canvasBar.edit"),
                  icon: <PencilIcon className="size-3.5" />,
                },
                {
                  value: "render",
                  label: t("templates.editor.canvasBar.renderPreview"),
                  icon: <EyeIcon className="size-3.5" />,
                  disabled: true,
                  title: t(
                    "templates.editor.canvasBar.renderPreviewUnavailable",
                  ),
                },
              ]}
            />
            <div className="flex items-center gap-2">
              {isMobile ? (
                <Sheet open={propertiesOpen} onOpenChange={setPropertiesOpen}>
                  <SheetTrigger
                    render={
                      <Button type="button" size="sm" variant="outline">
                        <SlidersHorizontalIcon
                          className="size-4"
                          data-icon="inline-start"
                        />
                        {t("templates.actions.properties")}
                      </Button>
                    }
                  />
                  <SheetContent
                    side="bottom"
                    className="h-[82svh] rounded-t-2xl p-0"
                  >
                    {propertiesPanel}
                  </SheetContent>
                </Sheet>
              ) : (
                <>
                  <span className="font-mono text-text-3 text-xs">
                    {t("templates.editor.canvasBar.widthSuffix", {
                      width: previewWidthPx,
                    })}
                  </span>
                  <div className="flex items-center gap-0.5 rounded-md border border-border-2 bg-surface-2 p-0.5">
                    {(["mobile", "tablet", "desktop"] as const).map((d) => {
                      const Icon = DEVICE_ICON[d];
                      return (
                        <Tooltip key={d}>
                          <TooltipTrigger
                            render={
                              <Button
                                type="button"
                                size="icon-xs"
                                variant={device === d ? "secondary" : "ghost"}
                                aria-label={t(
                                  `templates.editor.canvasBar.${d}` as TranslationKey,
                                )}
                                aria-pressed={device === d}
                                onClick={() => setDevice(d)}
                              >
                                <Icon className="size-4" />
                              </Button>
                            }
                          />
                          <TooltipContent>
                            {t(
                              `templates.editor.canvasBar.${d}` as TranslationKey,
                            )}
                          </TooltipContent>
                        </Tooltip>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </div>

          <div
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-24 md:px-8"
            style={{
              ...getTemplateStyleVars(props.styleConfiguration),
              backgroundColor: "var(--tpl-page-bg)",
            }}
          >
            <motion.div
              className="mx-auto w-full"
              initial={false}
              animate={{ maxWidth: previewWidthPx }}
              transition={{ type: "spring", stiffness: 260, damping: 30 }}
            >
              <div className="mt-6 mb-2 flex items-center justify-between gap-3">
                <span className="truncate font-medium text-[10px] text-text-3 uppercase tracking-[0.12em]">
                  {t("templates.editor.canvas.label")}
                </span>
                <span className="shrink-0 font-medium text-[10px] text-text-3 uppercase tracking-[0.12em]">
                  {t("templates.editor.canvas.widthSuffix", {
                    width: props.styleConfiguration.contentWidth,
                  })}
                </span>
              </div>
              <div
                className={cn(
                  "mb-8 w-full border",
                  getTemplatePaddingClass(
                    props.styleConfiguration.paddingDensity,
                  ),
                )}
                style={{
                  backgroundColor: "var(--tpl-content-bg)",
                  borderColor: "var(--tpl-border)",
                  borderRadius: "var(--tpl-card-radius)",
                  color: "var(--tpl-text)",
                }}
              >
                <EditorContent
                  editor={editor}
                  className={CANVAS_CONTENT_CLASS}
                />
                {/* Desktop block-reorder handle in the card's left gutter. Not
                    rendered while a config Dialog/Sheet is open (its "lock") so
                    it can't be grabbed behind the modal. */}
                {isMobile || configureOpen ? null : (
                  <BlockDragHandle
                    editor={editor}
                    onDragStart={() => {
                      setIsDragging(true);
                      setContextOpen(false);
                    }}
                    onDragEnd={() => setIsDragging(false)}
                  />
                )}
              </div>
            </motion.div>
          </div>
          {props.footer}
        </div>
        {isMobile ? null : (
          <AnimatePresence initial={false}>
            {panelOpen ? (
              <motion.aside
                key="properties-panel"
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: DESKTOP_PANEL_WIDTH, opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className="shrink-0 overflow-hidden border-border-1 border-l bg-surface"
              >
                <div
                  className="flex h-full flex-col"
                  style={{ width: DESKTOP_PANEL_WIDTH }}
                >
                  {propertiesPanel}
                </div>
              </motion.aside>
            ) : null}
          </AnimatePresence>
        )}
      </div>
      {!isMobile && selected !== null && blockAnchor !== null ? (
        <BlockFloatingToolbar
          editor={editor}
          selected={selected}
          open={contextOpen && !configureOpen && !isDragging}
          anchor={blockAnchor}
          variableCatalog={props.variableCatalog}
          onDismiss={dismissContext}
          onConfigure={openConfigure}
          disabled={props.readOnly}
        />
      ) : null}
      {selected !== null ? (
        selected.kind === "conditional_content" ? (
          // Visibility rules get a dedicated, editor-specific dialog (custom
          // header/helper/footer + Done-disable). Keyed by position so the
          // builder re-seeds its draft rows when a different rule is configured.
          <ConfigureVisibilityRuleDialog
            key={selected.pos}
            editor={editor}
            selected={selected}
            catalog={props.conditionCatalog}
            open={configureOpen}
            onOpenChange={setConfigureOpen}
            disabled={props.readOnly}
          />
        ) : (
          <BlockConfigSurface
            editor={editor}
            selected={selected}
            open={configureOpen}
            onOpenChange={setConfigureOpen}
            disabled={props.readOnly}
          />
        )
      ) : null}
    </TemplatesEditorProvider>
  );
};
