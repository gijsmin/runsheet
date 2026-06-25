/**
 * ImageBubbleContent story — the compact, icon-first image toolbar (width
 * dropdown, alignment icons, replace, expandable alt editor, move/duplicate/
 * delete) driven through a stub editor inside the shared EditorBubbleChrome.
 * The preview/resize live in the NodeView; positioning lives in
 * NodeSurfaceBubble.
 */
import { useTranslation } from "@runsheet/i18n";
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Editor } from "@tiptap/react";
import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";
import { blockBubbleAriaLabel } from "@/modules/templates/editor/components/bubble-menu/content/block-bubble-content";
import { ImageBubbleContent } from "@/modules/templates/editor/components/bubble-menu/content/image-bubble-content";
import { EditorBubbleChrome } from "@/modules/templates/editor/components/bubble-menu/editor-bubble-chrome";

type StoryArgs = { initialAttrs: Record<string, unknown>; disabled?: boolean };

const StatefulImageContent = ({
  initialAttrs,
  disabled = false,
}: StoryArgs) => {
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
    commands: { focus: () => true },
  } as unknown as Editor;

  return (
    <div className="flex min-h-[320px] items-center justify-center p-16">
      <EditorBubbleChrome ariaLabel={blockBubbleAriaLabel("image", t)}>
        <ImageBubbleContent
          editor={editor}
          selected={{ kind: "image", pos: 0, attrs, selectionType: "node" }}
          uploadHandler={async () => "11111111-1111-4111-8111-111111111111"}
          disabled={disabled}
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

/** Compact toolbar — a width dropdown, alignment icons, replace, alt, actions —
 *  not the old stacked form (no visible "Alignment"/"Alt text" field labels). */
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
    const toolbar = await body.findByRole("toolbar", { name: "Image options" });
    const bar = within(toolbar);
    // Width is a compact dropdown showing the current mode.
    await expect(
      bar.getByRole("combobox", { name: "Width" }),
    ).toHaveTextContent("Normal");
    // Icon-first actions are present…
    await expect(bar.getByRole("button", { name: "Left" })).toBeInTheDocument();
    await expect(
      bar.getByRole("button", { name: "Replace image" }),
    ).toBeInTheDocument();
    await expect(
      bar.getByRole("button", { name: "Edit alt text" }),
    ).toBeInTheDocument();
    await expect(
      bar.getByRole("button", { name: "Duplicate" }),
    ).toBeInTheDocument();
    await expect(
      bar.getByRole("button", { name: "Delete" }),
    ).toBeInTheDocument();
    // …and the old stacked form is gone (no visible field labels by default).
    expect(bar.queryByText("Alignment")).toBeNull();
    expect(bar.queryByText("Alt text")).toBeNull();
  },
};

/** Choosing a width mode through the dropdown; alignment then disables. */
export const ChangeWidthToStretched: Story = {
  args: { initialAttrs: { fileId: "img-1", widthMode: "normal" } },
  play: async () => {
    const body = within(document.body);
    const toolbar = await body.findByRole("toolbar", { name: "Image options" });
    const width = within(toolbar).getByRole("combobox", { name: "Width" });
    await userEvent.click(width);
    await userEvent.click(
      await body.findByRole("option", { name: "Stretched" }),
    );
    await expect(width).toHaveTextContent("Stretched");
    // Alignment doesn't apply to a stretched image — buttons disable.
    await expect(
      within(toolbar).getByRole("button", { name: "Center" }),
    ).toBeDisabled();
  },
};

/** Full width also disables alignment (it spans the content width). */
export const FullWidth: Story = {
  args: { initialAttrs: { fileId: "img-1", widthMode: "full" } },
  play: async () => {
    const body = within(document.body);
    const toolbar = await body.findByRole("toolbar", { name: "Image options" });
    await expect(
      within(toolbar).getByRole("combobox", { name: "Width" }),
    ).toHaveTextContent("Full width");
    await expect(
      within(toolbar).getByRole("button", { name: "Right" }),
    ).toBeDisabled();
  },
};

/** Alignment icon toggles communicate the active option via aria-pressed. */
export const AlignLeft: Story = {
  args: {
    initialAttrs: { fileId: "img-1", widthMode: "normal", alignment: "center" },
  },
  play: async () => {
    const body = within(document.body);
    const toolbar = await body.findByRole("toolbar", { name: "Image options" });
    const left = within(toolbar).getByRole("button", { name: "Left" });
    await expect(left).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(left);
    await expect(left).toHaveAttribute("aria-pressed", "true");
  },
};

/** The alt editor expands inline (no stacked form) and edits the alt attr. */
export const EditAlt: Story = {
  args: { initialAttrs: { fileId: "img-1", widthMode: "normal", alt: "" } },
  play: async () => {
    const body = within(document.body);
    const toolbar = await body.findByRole("toolbar", { name: "Image options" });
    await userEvent.click(
      within(toolbar).getByRole("button", { name: "Edit alt text" }),
    );
    const input = await body.findByLabelText("Alt text");
    await userEvent.type(input, "Stage map");
    await expect(input).toHaveValue("Stage map");
  },
};

/** Read-only: every editing control is disabled. */
export const ReadOnly: Story = {
  args: {
    initialAttrs: { fileId: "img-1", widthMode: "bleed", alt: "Banner" },
    disabled: true,
  },
  play: async () => {
    const body = within(document.body);
    const toolbar = await body.findByRole("toolbar", { name: "Image options" });
    await expect(
      within(toolbar).getByRole("combobox", { name: "Width" }),
    ).toBeDisabled();
    await expect(
      within(toolbar).getByRole("button", { name: "Replace image" }),
    ).toBeDisabled();
    await expect(
      within(toolbar).getByRole("button", { name: "Delete" }),
    ).toBeDisabled();
  },
};
