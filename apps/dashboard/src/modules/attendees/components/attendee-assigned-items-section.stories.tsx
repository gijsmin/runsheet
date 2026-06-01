import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent, within } from "storybook/test";
import { AttendeeAssignedItemsSection } from "@/modules/attendees/components/attendee-assigned-items-section";
import type { AttendeeAssignedItem } from "@/modules/attendees/lib/attendee-detail-records";

const NOW = "2026-05-20T10:00:00.000Z";

const ASSIGNED_ITEMS: AttendeeAssignedItem[] = [
  {
    id: "assigned_vip_1",
    status: "APPROVED",
    createdAt: NOW,
    item: {
      id: "item_vip",
      name: "VIP credential",
      category: "ACCESS",
      color: "#5E6AD2",
      icon: "badge",
      status: "ACTIVE",
    },
    eventDate: null,
  },
  {
    id: "assigned_vip_2",
    status: "APPROVED",
    createdAt: NOW,
    item: {
      id: "item_vip",
      name: "VIP credential",
      category: "ACCESS",
      color: "#5E6AD2",
      icon: "badge",
      status: "ACTIVE",
    },
    eventDate: null,
  },
  {
    id: "assigned_meal",
    status: "PENDING",
    createdAt: NOW,
    item: {
      id: "item_meal",
      name: "Meal voucher",
      category: "VOUCHER",
      color: "#15824B",
      icon: "ticket",
      status: "ACTIVE",
    },
    eventDate: {
      id: "date_friday",
      name: "Friday arrival",
      startsAt: "2026-05-22T16:00:00.000Z",
      endsAt: "2026-05-22T23:00:00.000Z",
      isShowDay: true,
    },
  },
];

const meta = {
  title: "Dashboard/Attendees/AttendeeAssignedItemsSection",
  component: AttendeeAssignedItemsSection,
  args: {
    assignedItems: ASSIGNED_ITEMS,
    eligibleItems: [
      { id: "item_vip", name: "VIP credential" },
      { id: "item_meal", name: "Meal voucher" },
    ],
    eventDates: [
      { id: "date_friday", label: "Friday arrival" },
      { id: "date_saturday", label: "Saturday show day" },
    ],
    timezone: "Europe/Berlin",
    canAssign: true,
    assignItem: fn(() => Promise.resolve({})),
    removeAssignedItem: fn(() => Promise.resolve({})),
    onChanged: fn(),
  },
  decorators: [
    (Story) => (
      <div className="min-h-[360px] w-[34rem] max-w-full bg-canvas py-2">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "fullscreen",
    viewport: { defaultViewport: "desktop" },
  },
} satisfies Meta<typeof AttendeeAssignedItemsSection>;

export default meta;

type Story = StoryObj<typeof meta>;

export const GroupedItems: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("2x VIP credential")).toBeInTheDocument();
    await expect(canvas.getByText("Meal voucher")).toBeInTheDocument();
    await expect(canvas.getByText("Friday arrival")).toBeInTheDocument();
    await expect(canvas.getByText("Pending")).toBeInTheDocument();
  },
};

export const Empty: Story = {
  args: {
    assignedItems: [],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("No items assigned")).toBeInTheDocument();
    await expect(
      canvas.getByRole("button", { name: /assign/i }),
    ).toBeInTheDocument();
  },
};

export const ReadOnly: Story = {
  args: {
    canAssign: false,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("2x VIP credential")).toBeInTheDocument();
    await expect(canvas.queryByRole("button", { name: /assign/i })).toBeNull();
    await expect(
      canvas.queryByRole("button", { name: /remove vip credential/i }),
    ).toBeNull();
  },
};

export const RemoveConfirmation: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // Open the row overflow menu, then choose Remove.
    await userEvent.click(
      canvas.getByRole("button", { name: /remove vip credential/i }),
    );
    await userEvent.click(
      await screen.findByRole("menuitem", { name: /remove/i }),
    );
    await expect(screen.getByText("Remove this item?")).toBeInTheDocument();
  },
};
