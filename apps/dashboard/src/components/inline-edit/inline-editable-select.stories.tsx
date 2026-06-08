import type { Meta, StoryObj } from "@storybook/react-vite";
import { InlineEditableSelect } from "./inline-editable-select";

const roleOptions = [
  { value: "owner", label: "Owner" },
  { value: "manager", label: "Manager" },
  { value: "viewer", label: "Viewer" },
];

const meta = {
  title: "Dashboard/Inline Edit/InlineEditableSelect",
  component: InlineEditableSelect,
  args: {
    label: "Role",
    value: "manager",
    placeholder: "Select role",
    options: roleOptions,
    validate: (value) => ({ ok: true, value }),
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
} satisfies Meta<typeof InlineEditableSelect>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Selected: Story = {};

export const OptionalEmpty: Story = {
  args: {
    value: null,
    required: false,
    clearLabel: "No role",
  },
};

export const ReadOnly: Story = {
  args: {
    readOnly: true,
  },
};
