import type { Meta, StoryObj } from "@storybook/react-vite";
import { InlineEditTrigger } from "./inline-edit-trigger";

const meta = {
  title: "Dashboard/Inline Edit/InlineEditTrigger",
  component: InlineEditTrigger,
  args: {
    ariaLabel: "Edit display name",
    children: "Ada Lovelace",
    onClick: () => {},
    className: "px-1.5 py-1 text-foreground text-sm hover:bg-hover",
  },
  decorators: [
    (Story) => (
      <div className="w-[min(20rem,calc(100vw-2rem))] rounded-lg border border-border bg-surface p-5">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
    app: {},
  },
} satisfies Meta<typeof InlineEditTrigger>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Rest state — reads as plain text until hovered/focused. */
export const Default: Story = {};

/** Trailing pencil cue revealed on hover/focus (fields that don't rely on the row). */
export const WithPencil: Story = {
  args: { pencil: true },
};

/** Disabled: non-interactive and dimmed. */
export const Disabled: Story = {
  args: { disabled: true },
};

/** Long values truncate so the row height stays stable. */
export const Truncated: Story = {
  args: {
    children: "A very long attendee display name that should truncate cleanly",
  },
};
