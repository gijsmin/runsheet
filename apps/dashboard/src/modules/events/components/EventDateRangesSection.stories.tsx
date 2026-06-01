import type { TranslationKey } from "@runsheet/i18n";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useRef, useState } from "react";
import { expect, userEvent, within } from "storybook/test";
import { EventDateRangesSection } from "@/modules/events/components/event-date-ranges-section";
import { getChipRowDefaults } from "@/modules/events/lib/event-date-chip";
import type { EventDateDraft } from "@/modules/events/lib/event-date-draft";
import { duplicateEventDateRow } from "@/modules/events/lib/event-date-form";

type SectionStoryArgs = {
  rows: EventDateDraft[];
  disabled?: boolean;
  serverErrorByRowId?: ReadonlyMap<string, TranslationKey>;
  bannerOverrideKey?: TranslationKey | null;
  lockedRemoveRowId?: string;
};

const at = (value: string) => new Date(value);

const SectionHarness = ({ rows: initialRows, ...rest }: SectionStoryArgs) => {
  const [rows, setRows] = useState(initialRows);
  const idRef = useRef(0);
  const nextId = () => `story-${idRef.current++}`;

  return (
    <EventDateRangesSection
      {...rest}
      rows={rows}
      emptyTitle="Add at least one Show day."
      emptyHint="Load-in, load-out, rehearsals and travel can be added too."
      onUpdateRow={(id, patch) =>
        setRows((current) =>
          current.map((row) => (row.id === id ? { ...row, ...patch } : row)),
        )
      }
      onRemoveRow={(id) =>
        setRows((current) => current.filter((row) => row.id !== id))
      }
      onDuplicateRow={(id) =>
        setRows((current) => {
          const source = current.find((row) => row.id === id);
          return source
            ? [...current, { id: nextId(), ...duplicateEventDateRow(source) }]
            : current;
        })
      }
      onAddPreset={(kind) =>
        setRows((current) => [
          ...current,
          {
            id: nextId(),
            name: null,
            isShowDay: getChipRowDefaults(kind).isShowDay,
            startsAt: null,
            endsAt: null,
          },
        ])
      }
    />
  );
};

const meta = {
  title: "Dashboard/Events/EventDateRangesSection",
  component: EventDateRangesSection,
  decorators: [
    (Story) => (
      <div className="w-[min(60rem,calc(100vw-2rem))]">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof EventDateRangesSection>;

export default meta;

type Story = StoryObj<SectionStoryArgs>;

export const Empty: Story = {
  args: { rows: [] },
  render: (args) => <SectionHarness {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Show day" }));
    await expect(
      canvas.getByRole("textbox", { name: /date name/i }),
    ).toBeInTheDocument();
  },
};

export const Mixed: Story = {
  args: {
    rows: [
      {
        id: "load-in",
        name: "Load-in",
        startsAt: at("2026-05-29T08:00:00"),
        endsAt: at("2026-05-29T16:00:00"),
        isShowDay: false,
      },
      {
        id: "main",
        name: "Main event",
        startsAt: at("2026-05-29T19:00:00"),
        endsAt: at("2026-05-30T03:00:00"),
        isShowDay: true,
      },
    ],
  },
  render: (args) => <SectionHarness {...args} />,
};

export const OverlapWarning: Story = {
  args: {
    rows: [
      {
        id: "load-in",
        name: "Load-in",
        startsAt: at("2026-05-29T18:00:00"),
        endsAt: at("2026-05-30T02:00:00"),
        isShowDay: false,
      },
      {
        id: "main",
        name: "Main event",
        startsAt: at("2026-05-29T20:00:00"),
        endsAt: at("2026-05-30T04:00:00"),
        isShowDay: true,
      },
    ],
  },
  render: (args) => <SectionHarness {...args} />,
};

export const BannerError: Story = {
  args: {
    rows: [
      {
        id: "main",
        name: "Main event",
        startsAt: at("2026-05-29T19:00:00"),
        endsAt: null,
        isShowDay: true,
      },
    ],
  },
  render: (args) => <SectionHarness {...args} />,
};

export const ReadOnly: Story = {
  args: {
    disabled: true,
    rows: [
      {
        id: "main",
        name: "Main event",
        startsAt: at("2026-05-29T19:00:00"),
        endsAt: at("2026-05-30T03:00:00"),
        isShowDay: true,
      },
    ],
  },
  render: (args) => <SectionHarness {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // Quick-add tray is hidden when disabled (no "Load-in" chip button).
    await expect(canvas.queryByRole("button", { name: "Load-in" })).toBeNull();
    // Row actions are hidden when disabled.
    await expect(
      canvas.queryByRole("button", { name: /duplicate date/i }),
    ).toBeNull();
  },
};
