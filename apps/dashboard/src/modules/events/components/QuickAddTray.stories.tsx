import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { ChipButton } from "@/modules/events/components/chip-button";
import { QuickAddTray } from "@/modules/events/components/quick-add-tray";

const meta = {
  title: "Dashboard/Events/QuickAddTray",
  component: QuickAddTray,
  decorators: [
    (Story) => (
      <div className="w-[min(56rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-border-2 bg-surface">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
    app: {},
  },
} satisfies Meta<typeof QuickAddTray>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    children: (
      <>
        <ChipButton onClick={fn()}>Show day</ChipButton>
        <ChipButton onClick={fn()}>Load-in</ChipButton>
        <ChipButton onClick={fn()}>Load-out</ChipButton>
        <ChipButton onClick={fn()}>Rehearsal</ChipButton>
        <ChipButton onClick={fn()}>Other</ChipButton>
      </>
    ),
  },
};

export const WithTrailingGhost: Story = {
  args: {
    children: (
      <>
        <ChipButton onClick={fn()}>Guests</ChipButton>
        <ChipButton onClick={fn()}>Crew</ChipButton>
        <ChipButton onClick={fn()}>Artists</ChipButton>
        <span className="ml-auto" />
        <ChipButton variant="ghost" disabled title="Coming soon">
          Copy from another event
        </ChipButton>
      </>
    ),
  },
};
