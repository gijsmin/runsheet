import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ComponentProps, useState } from "react";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import type { ItemRecord } from "@/modules/items/api/use-item-mutations";
import { ItemEditorPanel } from "@/modules/items/components/item-editor-panel";
import type { ItemDetailMode } from "@/modules/items/components/types";

const createItem = (overrides: Partial<ItemRecord> = {}): ItemRecord => ({
  id: "item_vip_wristband",
  name: "VIP Wristband",
  description: "Access credential for VIP guest areas.",
  category: "ACCESS",
  appliesToMode: "NOT_DATE_SPECIFIC",
  assignmentScope: "ATTENDEES",
  quantityLimitMode: "UNLIMITED",
  quantityLimit: null,
  color: "#5E6AD2",
  icon: "wristband",
  sortOrder: 0,
  status: "ACTIVE",
  dates: [],
  targetGuestlists: [],
  dateLimits: [],
  createdAt: "2026-05-01T10:00:00.000Z",
  updatedAt: "2026-05-01T10:00:00.000Z",
  ...overrides,
});

const vipItem = createItem();
const archivedItem = createItem({
  id: "item_parking",
  name: "Archived Parking Pass",
  category: "LOGISTICS",
  status: "ARCHIVED",
  quantityLimitMode: "TOTAL",
  quantityLimit: 120,
  color: "#64748B",
  icon: "car",
});

const perDateItem = createItem({
  id: "item_parking_active",
  name: "Parking Pass",
  category: "LOGISTICS",
  appliesToMode: "SPECIFIC_DATES",
  assignmentScope: "ATTENDEES",
  quantityLimitMode: "PER_DATE",
  quantityLimit: null,
  color: "#1E5C7E",
  icon: "car",
  dates: [
    {
      id: "date-fri",
      startsAt: "2026-06-21T10:00:00.000Z",
      endsAt: "2026-06-21T23:00:00.000Z",
      name: null,
      isShowDay: true,
    },
    {
      id: "date-sat",
      startsAt: "2026-06-22T10:00:00.000Z",
      endsAt: "2026-06-22T23:00:00.000Z",
      name: null,
      isShowDay: true,
    },
  ],
  dateLimits: [
    { eventDate: { id: "date-fri" }, limit: 60 },
    { eventDate: { id: "date-sat" }, limit: 40 },
  ],
});

const eventDates = [
  {
    id: "date-fri",
    startsAt: "2026-06-21T10:00:00.000Z",
    endsAt: "2026-06-21T23:00:00.000Z",
    name: null,
  },
  {
    id: "date-sat",
    startsAt: "2026-06-22T10:00:00.000Z",
    endsAt: "2026-06-22T23:00:00.000Z",
    name: null,
  },
];

const guestlists = [
  {
    id: "guestlist_vip",
    name: "VIP Guests",
    color: "#5E6AD2",
    activeCount: 84,
  },
  { id: "guestlist_press", name: "Press", color: "#EB5757", activeCount: 28 },
];

const editMode = (item: ItemRecord): ItemDetailMode => ({ kind: "edit", item });

const StatefulItemEditorPanel = (
  args: ComponentProps<typeof ItemEditorPanel>,
) => {
  const [tab, setTab] = useState(args.tab);
  return (
    <ItemEditorPanel
      {...args}
      tab={tab}
      onChangeTab={(next) => {
        setTab(next);
        args.onChangeTab(next);
      }}
    />
  );
};

const meta = {
  title: "Dashboard/Items/ItemEditorPanel",
  component: ItemEditorPanel,
  args: {
    mode: editMode(vipItem),
    tab: "details",
    canCreate: true,
    canUpdate: true,
    canArchive: true,
    canRestore: true,
    eventArchived: false,
    viewOnly: false,
    eventDates,
    guestlists,
    onStartCreate: fn(),
    onCancelCreate: fn(),
    onCloseEditor: fn(),
    onChangeTab: fn(),
    onCreate: fn(),
    onUpdate: fn(),
    onArchive: fn(),
    onRestore: fn(),
    onDirtyChange: fn(),
  },
  decorators: [
    (Story) => (
      <div className="flex min-h-[40rem] w-[min(48rem,calc(100vw-2rem))] bg-sidebar p-3">
        <Story />
      </div>
    ),
  ],
  parameters: { layout: "centered" },
} satisfies Meta<typeof ItemEditorPanel>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Create: Story = {
  args: {
    mode: { kind: "create" },
    tab: "details",
  },
};

export const EditDetails: Story = {
  args: {
    mode: editMode(vipItem),
    tab: "details",
  },
};

export const EditRules: Story = {
  args: {
    mode: editMode(perDateItem),
    tab: "rules",
  },
};

export const InvalidRulesSubmit: Story = {
  args: {
    mode: editMode(vipItem),
    tab: "rules",
    onChangeTab: fn(),
    onUpdate: fn(async () => undefined),
  },
  render: (args) => <StatefulItemEditorPanel {...args} />,
  play: async ({ args, canvas }) => {
    const totalLimitButton = canvas.getByRole("button", {
      name: /^total limit$/i,
    });
    await userEvent.click(totalLimitButton);
    await waitFor(() => {
      expect(totalLimitButton).toHaveAttribute("aria-pressed", "true");
    });
    await userEvent.click(canvas.getByRole("button", { name: /^details$/i }));
    const saveButton = canvas.getByRole("button", { name: /save changes/i });
    await waitFor(() => {
      expect(saveButton).toBeEnabled();
    });
    await userEvent.click(saveButton);

    await waitFor(() => {
      expect(canvas.getByRole("button", { name: /^rules$/i })).toHaveAttribute(
        "aria-current",
        "page",
      );
    });
    expect(args.onChangeTab).toHaveBeenCalledWith("rules");
    expect(args.onUpdate).not.toHaveBeenCalled();
  },
};

/** Submitting a save — the action bar buttons reflect the in-flight state via
 *  the onUpdate handler holding open the form's submission. */
export const UnsavedChanges: Story = {
  args: {
    mode: editMode(vipItem),
    tab: "details",
    onUpdate: fn(async () => {
      await new Promise<void>(() => {});
    }),
  },
};

export const Archived: Story = {
  args: {
    mode: editMode(archivedItem),
    tab: "details",
  },
};

/** Submitting state — onCreate never resolves so the action bar stays in its
 *  submit pose while the form is busy. */
export const Loading: Story = {
  args: {
    mode: { kind: "create" },
    tab: "details",
    onCreate: fn(async () => {
      await new Promise<void>(() => {});
    }),
  },
};

export const MobileFullScreen: Story = {
  args: {
    mode: editMode(vipItem),
    tab: "details",
  },
  parameters: { viewport: { defaultViewport: "mobileLg" } },
};

export const NotFound: Story = {
  args: {
    mode: { kind: "not-found" },
  },
};
