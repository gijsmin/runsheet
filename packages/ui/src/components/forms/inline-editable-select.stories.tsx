import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, within } from "storybook/test";
import { InlineEditableSelect } from "./inline-editable-select";

const tiers = [
  { value: "general", label: "General admission" },
  { value: "vip", label: "VIP" },
  { value: "crew", label: "Crew" },
];

const meta = {
  title: "UI/Forms/InlineEditableSelect",
  component: InlineEditableSelect,
  parameters: { layout: "centered" },
  args: {
    label: "Ticket tier",
    value: "vip",
    placeholder: "Pick a tier",
    options: tiers,
    validate: (draft: string | null) => ({ ok: true as const, value: draft }),
    commit: async () => {},
  },
  decorators: [
    (Story) => (
      <div className="w-[min(22rem,calc(100vw-2rem))]">
        <Story />
      </div>
    ),
  ],
  render: (args) => {
    const [value, setValue] = useState(args.value);
    return (
      <InlineEditableSelect
        {...args}
        value={value}
        commit={async (next) => {
          setValue(next);
          await args.commit(next);
        }}
      />
    );
  },
} satisfies Meta<typeof InlineEditableSelect>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("button", { name: "Edit Ticket tier" }),
    ).toBeInTheDocument();
  },
};

export const Empty: Story = {
  args: { value: null },
};

export const ReadOnly: Story = {
  args: { readOnly: true },
};
