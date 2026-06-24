/**
 * ImageBubbleContent story — the image header (label + SelectedBlockControls)
 * plus its inline config (alt / width / alignment) via BlockConfigPanel, driven
 * through a stub editor inside the shared EditorBubbleChrome. The preview/resize
 * live in the NodeView; positioning lives in NodeSurfaceBubble.
 */
import { useTranslation } from "@runsheet/i18n";
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Editor } from "@tiptap/react";
import { useState } from "react";
import { expect, within } from "storybook/test";
import { blockBubbleAriaLabel } from "@/modules/templates/editor/components/bubble-menu/content/block-bubble-content";
import { ImageBubbleContent } from "@/modules/templates/editor/components/bubble-menu/content/image-bubble-content";
import { EditorBubbleChrome } from "@/modules/templates/editor/components/bubble-menu/editor-bubble-chrome";

type StoryArgs = { initialAttrs: Record<string, unknown> };

const StatefulImageContent = ({ initialAttrs }: StoryArgs) => {
  const t = useTranslation();
  const [attrs, setAttrs] = useState(initialAttrs);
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
    <div className="flex min-h-[340px] items-center justify-center p-16">
      <EditorBubbleChrome ariaLabel={blockBubbleAriaLabel("image", t)}>
        <ImageBubbleContent
          editor={editor}
          selected={{ kind: "image", pos: 0, attrs, selectionType: "node" }}
          templateType="briefing_page"
          disabled={false}
        />
      </EditorBubbleChrome>
    </div>
  );
};

const meta = {
  title: "Dashboard/Templates/BubbleMenu/ImageBubbleContent",
  component: StatefulImageContent,
  parameters: { layout: "centered" },
} satisfies Meta<typeof StatefulImageContent>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    initialAttrs: {
      fileId: "img-1",
      alt: "Crew photo",
      widthMode: "normal",
      alignment: null,
    },
  },
  play: async () => {
    const body = within(document.body);
    await expect(
      await body.findByRole("toolbar", { name: "Image options" }),
    ).toBeInTheDocument();
    // The image config exposes the alt-text field.
    await expect(body.getByLabelText("Alt text")).toBeInTheDocument();
  },
};
