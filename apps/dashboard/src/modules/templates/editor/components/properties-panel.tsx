import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@runsheet/ui/components/ui/tabs";
import type { TemplateStyleConfiguration } from "@runsheet/validation";
import type { Editor } from "@tiptap/react";
import type { SelectedBlock } from "../core/editor-state";
import { BlockConfigPanel } from "./block-config-panel";
import { SelectedBlockControls } from "./selected-block-controls";
import { TemplateStylesForm } from "./template-styles-form";

export const PropertiesPanel = ({
  editor,
  selected,
  style,
  onStyleChange,
  disabled,
}: {
  editor: Editor;
  selected: SelectedBlock | null;
  style: TemplateStyleConfiguration;
  onStyleChange: (next: TemplateStyleConfiguration) => void;
  disabled: boolean;
}) => {
  const t = useTranslation();
  return (
    <Tabs defaultValue="styles" className="flex h-full flex-col">
      <TabsList variant="pill" className="m-3 shrink-0">
        <TabsTrigger value="styles">
          {t("templates.properties.templateStyles")}
        </TabsTrigger>
        <TabsTrigger value="block">
          {t("templates.properties.selectedBlock")}
        </TabsTrigger>
      </TabsList>
      <TabsContent
        value="styles"
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
      >
        <TemplateStylesForm
          value={style}
          onChange={onStyleChange}
          disabled={disabled}
        />
      </TabsContent>
      <TabsContent
        value="block"
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
      >
        {selected ? (
          <>
            <div className="flex items-center justify-between border-border-1 border-b px-4 py-2">
              <span className="font-medium text-sm text-text-1">
                {t(`templates.blocks.${selected.kind}` as TranslationKey)}
              </span>
              <SelectedBlockControls
                editor={editor}
                selected={selected}
                disabled={disabled}
              />
            </div>
            <BlockConfigPanel
              editor={editor}
              selected={selected}
              disabled={disabled}
            />
          </>
        ) : (
          <p className="p-4 text-text-3 text-sm">
            {t("templates.properties.noSelection")}
          </p>
        )}
      </TabsContent>
    </Tabs>
  );
};
