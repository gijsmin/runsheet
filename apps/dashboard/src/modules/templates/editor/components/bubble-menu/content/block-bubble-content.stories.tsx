/**
 * BlockBubbleContent stories (callout / static block / link block / dynamic
 * Configure). The variable and image surfaces have their own content components +
 * stories. Drives the content through a stub editor inside the shared
 * EditorBubbleChrome; positioning and Escape-to-close live in NodeSurfaceBubble,
 * covered by `core/template-editor`'s `SelectedBlockEscapeCloses` story.
 */
import { useTranslation } from "@runsheet/i18n";
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Editor } from "@tiptap/react";
import { useState } from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import {
  BlockBubbleContent,
  blockBubbleAriaLabel,
} from "@/modules/templates/editor/components/bubble-menu/content/block-bubble-content";
import { EditorBubbleChrome } from "@/modules/templates/editor/components/bubble-menu/editor-bubble-chrome";

type StoryArgs = {
  kind: string;
  initialAttrs: Record<string, unknown>;
  onConfigure: () => void;
};

const StatefulBlockContent = ({
  kind,
  initialAttrs,
  onConfigure,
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
  } as unknown as Editor;

  return (
    <div className="flex min-h-[300px] items-center justify-center p-16">
      <EditorBubbleChrome ariaLabel={blockBubbleAriaLabel(kind, t)}>
        <BlockBubbleContent
          editor={editor}
          selected={{ kind, pos: 0, attrs, selectionType: "node" }}
          templateType="briefing_page"
          onConfigure={onConfigure}
          disabled={false}
        />
      </EditorBubbleChrome>
    </div>
  );
};

const meta = {
  title: "Dashboard/Templates/BubbleMenu/BlockBubbleContent",
  component: StatefulBlockContent,
  args: { onConfigure: fn() },
  parameters: { layout: "centered" },
} satisfies Meta<typeof StatefulBlockContent>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Callout: a minimal bar with only the tone dropdown — no header or actions. */
export const CalloutSelected: Story = {
  args: { kind: "callout", initialAttrs: { tone: "warning" } },
  play: async () => {
    const body = within(document.body);
    await expect(
      await body.findByRole("toolbar", { name: "Callout options" }),
    ).toBeInTheDocument();
    await expect(body.getByLabelText("Tone")).toBeInTheDocument();
    expect(body.queryByLabelText("Move up")).toBeNull();
    expect(body.queryByLabelText("Delete")).toBeNull();
  },
};

/** Static block with several inline fields (header + SelectedBlockControls). */
export const ButtonSelected: Story = {
  args: {
    kind: "button",
    initialAttrs: { label: "Submit order", style: "primary", href: "" },
  },
  play: async () => {
    const body = within(document.body);
    await expect(await body.findByText("Button")).toBeInTheDocument();
    await expect(body.getByLabelText("Label")).toBeInTheDocument();
  },
};

/** Link block: routed through BlockConfigPanel with inline href + label fields
 *  (mirrors map_link). Regression guard for the classification gap that previously
 *  left an inserted link_block with no contextual surface. */
export const LinkBlockSelected: Story = {
  args: {
    kind: "link_block",
    initialAttrs: { href: "https://example.com", label: "Read more" },
  },
  play: async () => {
    const body = within(document.body);
    await expect(
      await body.findByRole("textbox", { name: "Link" }),
    ).toBeInTheDocument();
    await expect(
      body.getByRole("textbox", { name: "Label" }),
    ).toBeInTheDocument();
  },
};

/** Complex (render-time) block: summary + badge + Configure, no inline form. */
export const AttendeeTableSelected: Story = {
  args: {
    kind: "attendee_table",
    initialAttrs: {
      columns: ["name", "email", "status"],
      dataSource: "guestlist_attendees",
      renderMode: "row_per_attendee",
      sortBy: "name_asc",
      emptyBehavior: "hide",
    },
  },
  play: async ({ args }) => {
    const body = within(document.body);
    await expect(await body.findByText("Attendee table")).toBeInTheDocument();
    await expect(body.getByText("Resolves at render time")).toBeInTheDocument();
    expect(body.queryByText(/view time/i)).toBeNull();

    await userEvent.click(body.getByRole("button", { name: "Configure" }));
    await expect(args.onConfigure).toHaveBeenCalled();
  },
};
