import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@runsheet/ui/components/ui/sheet";
import { useIsMobile } from "@runsheet/ui/hooks/use-mobile";
import { cn } from "@runsheet/ui/lib/utils";
import type { TemplateStyleConfiguration } from "@runsheet/validation";
import { EditorContent } from "@tiptap/react";
import { SlidersHorizontalIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { EditorToolbar } from "../components/editor-toolbar";
import { PropertiesPanel } from "../components/properties-panel";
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
};

/**
 * Typography/spacing for the content prose. Colors come from the live style
 * configuration: the content card sets `color: var(--tpl-text)` so headings and
 * paragraphs inherit it, and links pick up the template accent.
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
);

/**
 * Config-driven editor surface: toolbar + canvas + properties (desktop side
 * panel / mobile bottom sheet). All dependencies arrive via props; no GraphQL,
 * route, mutation, or domain imports.
 */
export const TemplateEditor = (props: TemplateEditorProps) => {
  const t = useTranslation();
  const isMobile = useIsMobile();
  const [selected, setSelected] = useState<SelectedBlock | null>(null);
  const [propertiesOpen, setPropertiesOpen] = useState(false);

  const editor = useTemplateEditor({
    ...props,
    onSelectionChange: (next) => {
      setSelected(next);
      props.onSelectionChange?.(next);
    },
  });

  const contextValue = useMemo(
    () => ({
      resolveVariableLabel: (scope: string, key: string) =>
        resolveVariableLabel(props.variableCatalog, scope, key),
      resolveBlockLabel: (kind: string) =>
        t(`templates.blocks.${kind}` as TranslationKey),
      badges: {
        requiresRendering: t("templates.editor.insert.badgeRender"),
        placeholderOnly: t("templates.editor.block.placeholderOnly"),
        imagePlaceholder: t("templates.editor.media.imagePlaceholder"),
        fileDownloadPlaceholder: t(
          "templates.editor.media.fileDownloadPlaceholder",
        ),
        mapLinkPlaceholder: t("templates.editor.media.mapLinkPlaceholder"),
      },
      readOnly: props.readOnly,
    }),
    [props.variableCatalog, props.readOnly, t],
  );

  if (!editor) return null;

  const propertiesPanel = (
    <PropertiesPanel
      editor={editor}
      selected={selected}
      style={props.styleConfiguration}
      onStyleChange={props.onStyleChange}
      disabled={props.readOnly}
    />
  );

  return (
    <TemplatesEditorProvider value={contextValue}>
      <div className="flex h-full min-h-0 flex-col">
        <EditorToolbar
          editor={editor}
          variableCatalog={props.variableCatalog}
          blockRegistry={props.blockRegistry}
          uploadHandler={props.uploadHandler}
          disabled={props.readOnly}
        />
        {isMobile ? (
          <div className="flex shrink-0 items-center justify-end border-border-1 border-b bg-surface px-2 py-1">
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
        <div className="flex min-h-0 flex-1">
          <div
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 md:px-8"
            style={{
              ...getTemplateStyleVars(props.styleConfiguration),
              backgroundColor: "var(--tpl-page-bg)",
            }}
          >
            <div
              className={cn(
                "mx-auto my-8 w-full border",
                getTemplatePaddingClass(
                  props.styleConfiguration.paddingDensity,
                ),
              )}
              style={{
                maxWidth: "var(--tpl-content-width)",
                backgroundColor: "var(--tpl-content-bg)",
                borderColor: "var(--tpl-border)",
                borderRadius: "var(--tpl-card-radius)",
                color: "var(--tpl-text)",
              }}
            >
              <EditorContent editor={editor} className={CANVAS_CONTENT_CLASS} />
            </div>
          </div>
          {isMobile ? null : (
            <aside className="flex w-80 shrink-0 flex-col border-border-1 border-l bg-surface xl:w-96">
              {propertiesPanel}
            </aside>
          )}
        </div>
      </div>
    </TemplatesEditorProvider>
  );
};
