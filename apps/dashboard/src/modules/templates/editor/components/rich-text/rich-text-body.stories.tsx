import { useTranslation } from "@runsheet/i18n";
import { type BlockNode, DEFAULT_TEMPLATE_STYLE } from "@runsheet/validation";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, screen } from "storybook/test";
import { buildVariableScopeGroups } from "@/modules/templates/editor/registries/template-variable-catalog";
import { getTemplateStyleVars } from "../../lib/template-style";
import { RichTextBody } from "./rich-text-body";

const SAMPLE: BlockNode[] = [
  {
    type: "paragraph",
    content: [
      { type: "text", text: "Approach via the " },
      { type: "text", text: "South Gate", marks: [{ type: "bold" }] },
      { type: "text", text: " on Riverside Drive. Bring ID matching " },
      { type: "variable", attrs: { scope: "attendee", key: "firstName" } },
      { type: "text", text: "." },
    ],
  },
  {
    type: "bulletList",
    content: [
      {
        type: "listItem",
        content: [
          {
            type: "paragraph",
            content: [{ type: "text", text: "Shuttle every 20 min" }],
          },
        ],
      },
    ],
  },
];

const Demo = ({ active }: { active: boolean }) => {
  const t = useTranslation();
  const [content, setContent] = useState<BlockNode[]>(SAMPLE);
  return (
    // Outer padding gives the desktop floating toolbar room to hover above the
    // card; the inner `relative` box mirrors the real BlockCardShell anchor.
    <div className="p-12">
      <div
        className="relative max-w-xl rounded-lg border border-border-1 bg-surface p-4"
        style={getTemplateStyleVars(DEFAULT_TEMPLATE_STYLE)}
      >
        <RichTextBody
          content={content}
          active={active}
          readOnly={false}
          placeholder="Write the section…"
          variableCatalog={buildVariableScopeGroups("briefing_page", t)}
          onChange={setContent}
        />
      </div>
    </div>
  );
};

const meta = {
  title: "Templates/Editor/RichTextBody",
  component: Demo,
} satisfies Meta<typeof Demo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const InactivePreview: Story = {
  args: { active: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("South Gate")).toBeInTheDocument();
    // Variable renders as a humanized pill, in both static + active modes.
    await expect(canvas.getByText("First name")).toBeInTheDocument();
  },
};

export const ActiveEditing: Story = {
  args: { active: true },
  play: async ({ canvas }) => {
    // The inline toolbar is present only in the active body — it's portaled
    // (Floating-UI) so it escapes the card overflow; query it via `screen`.
    await expect(await screen.findByLabelText("Bold")).toBeInTheDocument();
    // …and the Tiptap instance renders the content incl. the variable pill.
    await expect(await canvas.findByText("First name")).toBeInTheDocument();
  },
};
