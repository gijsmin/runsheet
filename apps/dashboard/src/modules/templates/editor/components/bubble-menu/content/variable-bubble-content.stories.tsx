/**
 * VariableBubbleContent story — the inline variable token bar (change + delete),
 * driven through a stub editor inside the shared EditorBubbleChrome. The pill
 * anchoring (resolveVariableAnchor) lives in the coordinator and is exercised by
 * the full TemplateEditor stories.
 */
import { useTranslation } from "@runsheet/i18n";
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Editor } from "@tiptap/react";
import { useState } from "react";
import { expect, within } from "storybook/test";
import { blockBubbleAriaLabel } from "@/modules/templates/editor/components/bubble-menu/content/block-bubble-content";
import { VariableBubbleContent } from "@/modules/templates/editor/components/bubble-menu/content/variable-bubble-content";
import { EditorBubbleChrome } from "@/modules/templates/editor/components/bubble-menu/editor-bubble-chrome";
import { buildVariableScopeGroups } from "@/modules/templates/editor/registries/template-variable-catalog";

type StoryArgs = { initialAttrs: Record<string, unknown> };

const StatefulVariableContent = ({ initialAttrs }: StoryArgs) => {
  const t = useTranslation();
  const [attrs, setAttrs] = useState(initialAttrs);
  const variableCatalog = buildVariableScopeGroups("briefing_page", t);
  const editor = {
    chain: () => ({
      focus: () => ({
        updateAttributes: (_kind: string, patch: Record<string, unknown>) => ({
          run: () => {
            setAttrs((current) => ({ ...current, ...patch }));
            return true;
          },
        }),
      }),
    }),
  } as unknown as Editor;

  return (
    <div className="flex min-h-[260px] items-center justify-center p-16">
      <EditorBubbleChrome ariaLabel={blockBubbleAriaLabel("variable", t)}>
        <VariableBubbleContent
          editor={editor}
          selected={{ kind: "variable", pos: 0, attrs, selectionType: "node" }}
          variableCatalog={variableCatalog}
          disabled={false}
        />
      </EditorBubbleChrome>
    </div>
  );
};

const meta = {
  title: "Dashboard/Templates/BubbleMenu/VariableBubbleContent",
  component: StatefulVariableContent,
  parameters: { layout: "centered" },
} satisfies Meta<typeof StatefulVariableContent>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { initialAttrs: { scope: "event", key: "name" } },
  play: async () => {
    const body = within(document.body);
    await expect(
      await body.findByRole("toolbar", { name: "Variable options" }),
    ).toBeInTheDocument();
    // The combobox shows the current variable's resolved label.
    await expect(body.getByText("Event name")).toBeInTheDocument();
  },
};
