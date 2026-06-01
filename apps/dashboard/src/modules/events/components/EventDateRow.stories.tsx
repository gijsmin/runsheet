import type { TranslationKey } from "@runsheet/i18n";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import { EventDateRow } from "@/modules/events/components/event-date-row";
import type { EventDateDraft } from "@/modules/events/lib/event-date-draft";
import { validateEventDateRow } from "@/modules/events/lib/event-date-form";

type RowStoryArgs = {
  row: EventDateDraft;
  serverErrorKey?: TranslationKey | null;
  disabled?: boolean;
  removeLocked?: boolean;
  onUpdate: (patch: Partial<EventDateDraft>) => void;
  onDuplicate: () => void;
  onRemove: () => void;
};

const baseRow = (overrides: Partial<EventDateDraft> = {}): EventDateDraft => ({
  id: "row-1",
  name: "Main event",
  startsAt: new Date("2026-05-29T19:00:00"),
  endsAt: new Date("2026-05-30T03:00:00"),
  isShowDay: true,
  ...overrides,
});

const EventDateRowHarness = ({
  row: initial,
  onUpdate,
  ...rest
}: RowStoryArgs) => {
  const [row, setRow] = useState(initial);
  return (
    <EventDateRow
      {...rest}
      row={row}
      validation={validateEventDateRow(row, [row])}
      onUpdate={(patch) => {
        setRow((current) => ({ ...current, ...patch }));
        onUpdate(patch);
      }}
    />
  );
};

const meta = {
  title: "Dashboard/Events/EventDateRow",
  component: EventDateRow,
  decorators: [
    (Story) => (
      <div className="w-[min(60rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-border-2 bg-surface">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof EventDateRow>;

export default meta;

type Story = StoryObj<RowStoryArgs>;

const baseArgs: RowStoryArgs = {
  row: baseRow(),
  onUpdate: fn(),
  onDuplicate: fn(),
  onRemove: fn(),
};

export const CrossMidnight: Story = {
  args: baseArgs,
  render: (args) => <EventDateRowHarness {...args} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: /duplicate date/i }),
    );
    await expect(args.onDuplicate).toHaveBeenCalled();

    const name = canvas.getByRole("textbox", { name: /date name/i });
    await userEvent.type(name, "!");
    await expect(args.onUpdate).toHaveBeenCalled();
  },
};

export const MissingEnd: Story = {
  args: { ...baseArgs, row: baseRow({ endsAt: null }) },
  render: (args) => <EventDateRowHarness {...args} />,
};

export const EndBeforeStart: Story = {
  args: {
    ...baseArgs,
    row: baseRow({
      startsAt: new Date("2026-05-30T03:00:00"),
      endsAt: new Date("2026-05-29T19:00:00"),
    }),
  },
  render: (args) => <EventDateRowHarness {...args} />,
};

export const ServerError: Story = {
  args: {
    ...baseArgs,
    serverErrorKey: "events.settings.general.errors.dateOverlap",
  },
  render: (args) => <EventDateRowHarness {...args} />,
};

export const RemoveLocked: Story = {
  args: { ...baseArgs, removeLocked: true },
  render: (args) => <EventDateRowHarness {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.queryByRole("button", { name: /remove date/i }),
    ).toBeNull();
  },
};

export const ReadOnly: Story = {
  args: { ...baseArgs, disabled: true },
  render: (args) => <EventDateRowHarness {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.queryByRole("button", { name: /duplicate date/i }),
    ).toBeNull();
  },
};
