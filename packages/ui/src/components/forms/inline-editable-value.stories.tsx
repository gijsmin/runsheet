import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";
import { InlineEditableValue } from "./inline-editable-value";

const meta = {
  title: "UI/Forms/InlineEditableValue",
  component: InlineEditableValue,
  parameters: { layout: "centered" },
  args: {
    value: "Summer Festival 2026",
    placeholder: "Untitled event",
    ariaLabel: "Edit event name",
    validate: (draft: string) => ({
      ok: true as const,
      value: draft.trim() === "" ? null : draft.trim(),
    }),
    commit: async () => {},
  },
  decorators: [
    (Story) => (
      <div className="w-[min(26rem,calc(100vw-2rem))]">
        <Story />
      </div>
    ),
  ],
  render: (args) => {
    const [value, setValue] = useState(args.value);
    return (
      <InlineEditableValue
        {...args}
        value={value}
        commit={async (next) => {
          setValue((next as string | null) ?? "");
          await args.commit(next);
        }}
      />
    );
  },
} satisfies Meta<typeof InlineEditableValue>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Title: Story = {
  args: {
    className: "font-heading text-2xl font-semibold",
    matchPreviewWidth: true,
    minWidth: "8rem",
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: "Edit event name" }),
    );
    await expect(canvas.getByRole("textbox")).toBeInTheDocument();
  },
};

export const Empty: Story = {
  args: { value: null },
};

export const ReadOnly: Story = {
  args: { readOnly: true },
};
