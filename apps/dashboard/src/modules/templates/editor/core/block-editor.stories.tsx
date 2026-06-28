import { useTranslation } from "@runsheet/i18n";
import {
  createDefaultDocument,
  DEFAULT_TEMPLATE_STYLE,
  type TemplateDocument,
  type TemplateStyleConfiguration,
  type TemplateType,
} from "@runsheet/validation";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent } from "storybook/test";
import { MOCK_CONDITION_DATA } from "@/modules/templates/editor/__fixtures__/condition-catalog-data";
import { sampleBriefingDocument } from "@/modules/templates/editor/__fixtures__/template-documents";
import { BlockEditor } from "@/modules/templates/editor/core/block-editor";
import { buildInsertMenuBlocks } from "@/modules/templates/editor/registries/template-block-registry";
import { buildConditionCatalog } from "@/modules/templates/editor/registries/template-condition-catalog";
import { buildVariableScopeGroups } from "@/modules/templates/editor/registries/template-variable-catalog";

const StatefulBlockEditor = ({
  initialType,
  readOnly = false,
  initialContent,
}: {
  initialType: TemplateType;
  readOnly?: boolean;
  initialContent?: TemplateDocument;
}) => {
  const t = useTranslation();
  const [style, setStyle] = useState<TemplateStyleConfiguration>(
    DEFAULT_TEMPLATE_STYLE,
  );
  return (
    <div className="h-[720px] w-full overflow-hidden border-border-1 border-t bg-surface">
      <BlockEditor
        templateType={initialType}
        content={initialContent ?? createDefaultDocument(initialType)}
        variableCatalog={buildVariableScopeGroups(initialType, t)}
        blockRegistry={buildInsertMenuBlocks(initialType, t)}
        conditionCatalog={buildConditionCatalog(
          initialType,
          MOCK_CONDITION_DATA,
          t,
        )}
        styleConfiguration={style}
        readOnly={readOnly}
        uploadHandler={async () => undefined}
        placeholder={t("templates.editor.canvas.placeholder")}
        typeValue={initialType}
        typeLocked
        onTypeChange={() => undefined}
        onDocChange={() => undefined}
        onStyleChange={setStyle}
      />
    </div>
  );
};

const meta = {
  title: "Templates/Editor/BlockEditor",
  component: StatefulBlockEditor,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof StatefulBlockEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Briefing: Story = {
  args: {
    initialType: "briefing_page",
    initialContent: sampleBriefingDocument,
  },
  play: async ({ canvas }) => {
    // Flat fixture normalizes to the section model: system group + sections.
    await expect(canvas.getByText("System · required")).toBeInTheDocument();
    await expect(canvas.getByText("Sections · editable")).toBeInTheDocument();
    await expect(canvas.getByText("Event header")).toBeInTheDocument();
  },
};

export const AttendeeEmail: Story = {
  args: { initialType: "attendee_email" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Email body")).toBeInTheDocument();
    // The default attendee email seeds the required confirmation button.
    await expect(canvas.getByText("Email button")).toBeInTheDocument();
  },
};

export const SelectingABlockOpensSettings: Story = {
  args: {
    initialType: "briefing_page",
    initialContent: sampleBriefingDocument,
  },
  play: async ({ canvas }) => {
    // The styles panel ("Properties") is the default; selecting a block switches
    // the right panel to block settings.
    await expect(canvas.getByText("Properties")).toBeInTheDocument();
    await userEvent.click(canvas.getByText("Event header"));
    await expect(canvas.getByText("Block settings")).toBeInTheDocument();
  },
};

export const ReadOnly: Story = {
  args: {
    initialType: "briefing_page",
    initialContent: sampleBriefingDocument,
    readOnly: true,
  },
};
