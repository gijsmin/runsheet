import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@runsheet/ui/components/ui/sheet";
import { useIsMobile } from "@runsheet/ui/hooks/use-mobile";
import { cn } from "@runsheet/ui/lib/utils";
import { AnimatePresence, motion } from "@runsheet/ui/motion/react";
import {
  DEFAULT_TEMPLATE_STYLE,
  type TemplateStyleConfiguration,
  type TemplateType,
} from "@runsheet/validation";
import { EditorContent } from "@tiptap/react";
import { SlidersHorizontalIcon } from "lucide-react";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
} from "react";
import { BlockConfigSurface } from "../components/block-config-surface";
// Desktop-only block drag/select handle (mobile uses the bottom context bar).
import { BlockDragHandle } from "../components/block-drag-handle";
import { EditorContextualSurfaces } from "../components/bubble-menu";
import { ConfigureVisibilityRuleDialog } from "../components/configure-visibility-rule-dialog";
import {
  EditorToolbar,
  type PreviewDevice,
} from "../components/editor-toolbar";
import { PropertiesPanel } from "../components/properties-panel";
import { CONTENT_PADDING, getTemplateStyleVars } from "../lib/template-style";
import { TemplatesEditorProvider } from "./editor-context";
import { useEditorContextValue } from "./editor-context-value";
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
  /**
   * Focus the editor at the document start once on load. Opt-in (the editing
   * form sets it; Storybook leaves it off). Self-gated to desktop + editable —
   * autofocusing on mobile would pop the keyboard, and read-only has nothing to
   * edit.
   */
  autoFocus?: boolean;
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

const PREVIEW_WIDTH = { mobile: 390, tablet: 768 } as const;
/** Desktop properties-panel width, animated between open and collapsed. */
const DESKTOP_PANEL_WIDTH = 384;

/**
 * Config-driven editor surface: toolbar + canvas bar + centered document card +
 * properties panel (desktop side panel / mobile bottom sheet). The canvas root
 * publishes the live `--tpl-*` style variables so the card and node-views
 * preview the saved configuration. Contextual menus (link/block surfaces) are
 * owned by {@link EditorContextualSurfaces}. No GraphQL, route, or mutation
 * imports.
 */
export const TemplateEditor = (props: TemplateEditorProps) => {
  const t = useTranslation();
  const isMobile = useIsMobile();
  const [selected, setSelected] = useState<SelectedBlock | null>(null);
  const [propertiesOpen, setPropertiesOpen] = useState(false);
  // `configureOpen` drives the full configuration Dialog/Sheet.
  const [configureOpen, setConfigureOpen] = useState(false);
  // True while a block is being drag-reordered, so the contextual surfaces stay
  // suppressed (the drag handle selects the dragged node mid-drag).
  const [isDragging, setIsDragging] = useState(false);
  const [device, setDevice] = useState<PreviewDevice>("desktop");
  const [linkCreateOpen, setLinkCreateOpen] = useState(false);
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

  // Re-render on every editor transaction so the inline config controls that read
  // live node attrs (via `liveBlockAttrs`) reflect in-place attr edits. Those
  // controls have no Tiptap subscription of their own, and an attr-only
  // `updateAttributes` keeps the same selection — so `onSelectionChange` never
  // re-fires to refresh them. This tick is load-bearing: without it, editing a
  // block's attrs from the bubble wouldn't update the control until the selection
  // moved. (The coordinator does NOT depend on this — it self-subscribes via
  // `useEditorBubbleSurface`.)
  const [, bumpOnTransaction] = useReducer((count: number) => count + 1, 0);
  useEffect(() => {
    if (!editor) return;
    editor.on("transaction", bumpOnTransaction);
    return () => {
      editor.off("transaction", bumpOnTransaction);
    };
  }, [editor]);

  // Autofocus the editor at the document start once it's ready (opt-in). Skip on
  // mobile (would pop the keyboard) and when read-only; match useIsMobile's
  // breakpoint directly to avoid its initial-false settling delay.
  // `scrollIntoView: false` keeps the page from jumping to the canvas on load.
  const didAutoFocus = useRef(false);
  useEffect(() => {
    if (didAutoFocus.current || !editor || !props.autoFocus || props.readOnly) {
      return;
    }
    if (typeof window !== "undefined" && window.innerWidth < 768) return;
    didAutoFocus.current = true;
    editor.commands.focus("end", { scrollIntoView: false });
  }, [editor, props.autoFocus, props.readOnly]);

  const openConfigure = useCallback(() => setConfigureOpen(true), []);

  const contextValue = useEditorContextValue({
    variableCatalog: props.variableCatalog,
    conditionCatalog: props.conditionCatalog,
    readOnly: props.readOnly,
    resolveImageUrl: props.resolveImageUrl,
    onConfigureBlock: openConfigure,
  });

  if (!editor) return null;

  const previewWidthPx =
    device === "desktop"
      ? DEFAULT_TEMPLATE_STYLE.contentWidth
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
            device={device}
            onDeviceChange={setDevice}
            onCreateLink={() => setLinkCreateOpen(true)}
          />
          {/* Contextual menus: link surfaces + node bar. The coordinator owns
              which one shows; the mobile node bar docks here. */}
          <EditorContextualSurfaces
            editor={editor}
            selected={selected}
            templateType={props.templateType}
            variableCatalog={props.variableCatalog}
            uploadHandler={props.uploadHandler}
            readOnly={props.readOnly}
            isMobile={isMobile}
            configureOpen={configureOpen}
            isDragging={isDragging}
            linkCreateOpen={linkCreateOpen}
            onCloseLinkCreate={() => setLinkCreateOpen(false)}
            onConfigure={openConfigure}
          />

          {isMobile ? (
            <div className="flex shrink-0 items-center justify-end border-border-1 border-b bg-surface px-3 py-1.5">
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
            </div>
          ) : null}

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
              <div
                className={cn("mt-6 mb-8 w-full border", CONTENT_PADDING)}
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
                {/* Desktop block drag/select handle in the card's left gutter.
                    Not rendered while a config Dialog/Sheet is open (its "lock")
                    so it can't be grabbed behind the modal. */}
                {isMobile || configureOpen ? null : (
                  <BlockDragHandle
                    editor={editor}
                    onDragStart={() => setIsDragging(true)}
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
            templateType={props.templateType}
            uploadHandler={props.uploadHandler}
            open={configureOpen}
            onOpenChange={setConfigureOpen}
            disabled={props.readOnly}
          />
        )
      ) : null}
    </TemplatesEditorProvider>
  );
};
