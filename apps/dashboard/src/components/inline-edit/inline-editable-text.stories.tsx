import type { Meta, StoryObj } from "@storybook/react-vite";
import { InlineEditableText } from "./inline-editable-text";

const meta = {
  title: "Dashboard/Inline Edit/InlineEditableText",
  component: InlineEditableText,
  args: {
    label: "Display name",
    value: "Ada Lovelace",
    placeholder: "Add display name",
    validate: (draft) =>
      draft.trim()
        ? { ok: true, value: draft.trim() }
        : { ok: false, errorKey: "errors.invalidRequest" },
    commit: async () => undefined,
  },
  decorators: [
    (Story) => (
      <div className="w-[min(24rem,calc(100vw-2rem))] rounded-lg border border-border bg-surface p-5">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
    app: {},
  },
} satisfies Meta<typeof InlineEditableText>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Filled: Story = {};

export const EmptyRequired: Story = {
  args: {
    value: null,
    required: true,
  },
};

export const Multiline: Story = {
  args: {
    label: "Notes",
    value: "Prefers email for schedule changes.",
    placeholder: "Add notes",
    multiline: true,
  },
};

export const ReadOnly: Story = {
  args: {
    readOnly: true,
  },
};
