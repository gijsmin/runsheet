import type { TemplateType } from "@runsheet/validation";
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Editor } from "@tiptap/react";
import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";
import { BlockConfigPanel } from "@/modules/templates/editor/components/block-config-panel";

type StoryArgs = {
  kind: string;
  initialAttrs: Record<string, unknown>;
  templateType?: TemplateType;
};

/** Renders the panel against a stub editor whose `updateAttributes` mutates
 *  local story state, so toggles/selects are interactive without Tiptap. */
const StatefulBlockConfig = ({
  kind,
  initialAttrs,
  templateType = "briefing_page",
}: StoryArgs) => {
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
    <div className="w-80 overflow-hidden rounded-xl border border-border-2 bg-surface">
      <BlockConfigPanel
        editor={editor}
        selected={{ kind, pos: 0, attrs, selectionType: "node" }}
        templateType={templateType}
        disabled={false}
      />
    </div>
  );
};

const meta = {
  title: "Dashboard/Templates/BlockConfigPanel",
  component: StatefulBlockConfig,
  parameters: { layout: "centered" },
} satisfies Meta<typeof StatefulBlockConfig>;

export default meta;

type Story = StoryObj<typeof meta>;

export const AttendeeTable: Story = {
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
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const checkboxes = canvas.getAllByRole("checkbox");
    const company = checkboxes[2];
    if (!company) throw new Error("expected a Company column checkbox");
    await expect(company).not.toBeChecked();
    await userEvent.click(company);
    await expect(company).toBeChecked();
  },
};

export const Button: Story = {
  args: { kind: "button", initialAttrs: { label: "Collect credential" } },
  play: async ({ canvas }) => {
    // Visible text only; destination is a read-only preset (no freeform href).
    await expect(canvas.getByLabelText("Label")).toHaveValue(
      "Collect credential",
    );
    await expect(
      canvas.getByText("The attendee briefing page"),
    ).toBeInTheDocument();
    expect(canvas.queryByLabelText("Link")).toBeNull();
  },
};

export const OrderButton: Story = {
  args: {
    kind: "button",
    initialAttrs: { label: "View order" },
    templateType: "order_email",
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("The order page")).toBeInTheDocument();
  },
};

export const LinkBlock: Story = {
  args: {
    kind: "link_block",
    initialAttrs: { href: "https://example.com", label: "Read more" },
  },
};

export const Image: Story = {
  args: { kind: "image", initialAttrs: { alt: "Stage map" } },
};
