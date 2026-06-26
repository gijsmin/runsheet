import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";
import type { InlineValidator } from "./inline-edit-types";
import { InlineEditableText } from "./inline-editable-text";

const noopValidate: InlineValidator<string, string | null> = (draft) => ({
  ok: true,
  value: draft.trim() === "" ? null : draft.trim(),
});

const meta = {
  title: "UI/Forms/InlineEditableText",
  component: InlineEditableText,
  parameters: { layout: "centered" },
  args: {
    label: "Phone",
    value: "+31 6 12 34 56 78",
    placeholder: "Add a phone number",
    validate: noopValidate,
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
      <InlineEditableText
        {...args}
        value={value}
        commit={async (next) => {
          setValue((next as string | null) ?? "");
          await args.commit(next);
        }}
      />
    );
  },
} satisfies Meta<typeof InlineEditableText>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Edit Phone" }));
    await expect(canvas.getByRole("textbox")).toBeInTheDocument();
  },
};

export const Empty: Story = {
  args: { value: null },
};

export const Multiline: Story = {
  args: {
    label: "Notes",
    value: "VIP guest — seat near the stage.",
    placeholder: "Add notes",
    multiline: true,
  },
};

export const Email: Story = {
  args: {
    label: "Email",
    value: "ada@example.com",
    placeholder: "Add an email",
    type: "email",
    validate: (draft: string) => {
      const trimmed = draft.trim();
      if (trimmed === "") return { ok: true as const, value: null };
      if (!trimmed.includes("@"))
        return { ok: false as const, error: "Enter a valid email address" };
      return { ok: true as const, value: trimmed };
    },
  },
};

export const ReadOnly: Story = {
  args: { readOnly: true },
};
