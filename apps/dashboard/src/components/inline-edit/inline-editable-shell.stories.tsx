import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import {
  InlineEditableField,
  InlineError,
  ReadValueButton,
  StaticValue,
} from "./inline-editable-shell";

const meta = {
  title: "Dashboard/Inline Edit/InlineEditableShell",
  component: InlineEditableField,
  args: {
    label: "Phone",
    children: null,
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
} satisfies Meta<typeof InlineEditableField>;

export default meta;

type Story = StoryObj<typeof meta>;

export const EditableValue: Story = {
  render: (args) => (
    <InlineEditableField {...args}>
      <ReadValueButton
        display="+31 20 123 4567"
        placeholder="Add phone"
        ariaLabel="Edit phone"
        controlId="phone"
        errorId="phone-error"
        hasError={false}
        onActivate={fn()}
      />
    </InlineEditableField>
  ),
};

export const PendingRequired: Story = {
  args: {
    required: true,
    pending: true,
  },
  render: (args) => (
    <InlineEditableField {...args}>
      <StaticValue display="Northstar Events" placeholder="Add name" />
    </InlineEditableField>
  ),
};

export const WithError: Story = {
  render: (args) => (
    <InlineEditableField {...args}>
      <ReadValueButton
        display=""
        placeholder="Add phone"
        ariaLabel="Edit phone"
        controlId="phone-error-control"
        errorId="phone-error"
        hasError
        onActivate={fn()}
      />
      <InlineError id="phone-error" message="Enter a valid phone number." />
    </InlineEditableField>
  ),
};
