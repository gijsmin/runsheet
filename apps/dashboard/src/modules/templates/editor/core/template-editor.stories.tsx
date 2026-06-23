import { useTranslation } from "@runsheet/i18n";
import {
  DEFAULT_TEMPLATE_STYLE,
  emptyTemplateDocument,
  parseTemplateDocument,
  type TemplateDocument,
  type TemplateStyleConfiguration,
  type TemplateType,
} from "@runsheet/validation";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { TemplateEditor } from "@/modules/templates/editor/core/template-editor";
import { buildInsertMenuBlocks } from "@/modules/templates/editor/registries/template-block-registry";
import { buildVariableScopeGroups } from "@/modules/templates/editor/registries/template-variable-catalog";

/** A briefing document exercising variable pills, a heading, and a dynamic
 *  attendee-table block — so label resolution and placeholder rendering are
 *  visible (the empty story can't show them). */
const sampleBriefingDocument: TemplateDocument = parseTemplateDocument({
  type: "doc",
  version: emptyTemplateDocument().version,
  content: [
    {
      type: "heading",
      attrs: { level: 2 },
      content: [
        { type: "text", text: "Welcome to " },
        { type: "variable", attrs: { scope: "event", key: "name" } },
      ],
    },
    {
      type: "paragraph",
      content: [
        { type: "text", text: "Hi " },
        { type: "variable", attrs: { scope: "attendee", key: "firstName" } },
        { type: "text", text: ", your credential is linked to " },
        { type: "variable", attrs: { scope: "attendee", key: "email" } },
        { type: "text", text: "." },
      ],
    },
    {
      type: "attendee_table",
      attrs: {
        dataSource: "guestlist_attendees",
        renderMode: "row_per_attendee",
        sortBy: "name_asc",
        columns: ["name", "email", "status"],
        emptyBehavior: "show_message",
      },
    },
  ],
});

const StatefulEditor = ({
  initialType,
  readOnly,
  initialContent,
}: {
  initialType: TemplateType;
  readOnly: boolean;
  initialContent?: TemplateDocument;
}) => {
  const t = useTranslation();
  const [type, setType] = useState<TemplateType>(initialType);
  const [content, setContent] = useState(
    () => initialContent ?? emptyTemplateDocument(),
  );
  const [style, setStyle] = useState<TemplateStyleConfiguration>(
    DEFAULT_TEMPLATE_STYLE,
  );
  return (
    <div className="h-[720px] w-full overflow-hidden border-border-1 border-t bg-surface">
      <TemplateEditor
        templateType={type}
        content={content}
        variableCatalog={buildVariableScopeGroups(type, t)}
        blockRegistry={buildInsertMenuBlocks(type, t)}
        styleConfiguration={style}
        readOnly={readOnly}
        uploadHandler={async () => undefined}
        placeholder={t("templates.editor.canvas.placeholder")}
        typeValue={type}
        typeLocked={false}
        onTypeChange={setType}
        onChange={setContent}
        onStyleChange={setStyle}
      />
    </div>
  );
};

const meta = {
  title: "Dashboard/Templates/TemplateEditor",
  component: StatefulEditor,
  args: { initialType: "briefing_page", readOnly: false },
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof StatefulEditor>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Empty canvas: the document card, canvas-context label, and "Start writing…"
 *  placeholder, with the live-style properties panel. */
export const Empty: Story = {};

export const ReadOnly: Story = {
  args: { readOnly: true },
};

/** Document with variable pills (resolved to human labels), a heading, and a
 *  dynamic attendee-table placeholder — exercises label resolution, the
 *  block-type toolbar control, and the in-canvas dynamic block + sample table. */
export const WithContent: Story = {
  args: { initialContent: sampleBriefingDocument },
};
