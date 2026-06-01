import { DndContext } from "@dnd-kit/core";
import { SortableContext } from "@dnd-kit/sortable";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import type { GuestlistRecord } from "@/modules/guestlists/api/use-guestlists";
import { GuestlistListRow } from "@/modules/guestlists/components/guestlist-list-row";
import { createMockGuestlist } from "@/storybook/mocks/factories";

const vipGuestlist = createMockGuestlist();

const archivedGuestlist = createMockGuestlist({
  id: "guestlist_archived",
  name: "Archived Sponsors",
  slug: "archived-sponsors",
  codePrefix: "ARC",
  status: "ARCHIVED",
  sortOrder: 2,
});

const meta = {
  title: "Dashboard/Guestlists/GuestlistListRow",
  component: GuestlistListRow,
  args: {
    guestlist: vipGuestlist,
    selected: false,
    canArchive: true,
    canRestore: true,
    canReorder: true,
    onSelect: fn(),
    onArchive: fn(),
    onRestore: fn(),
    onMoveUp: fn(),
    onMoveDown: fn(),
  },
  decorators: [
    (Story, { args }) => {
      const guestlist = args.guestlist as GuestlistRecord;
      return (
        <DndContext>
          <SortableContext items={[guestlist.id]}>
            <div className="w-[min(42rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-border bg-surface">
              <Story />
            </div>
          </SortableContext>
        </DndContext>
      );
    },
  ],
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof GuestlistListRow>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Active: Story = {};

export const Selected: Story = {
  args: {
    selected: true,
  },
};

export const Archived: Story = {
  args: {
    guestlist: archivedGuestlist,
  },
};

export const ActionsDisabled: Story = {
  args: {
    canArchive: false,
    canRestore: false,
    canReorder: false,
  },
};

export const LongName: Story = {
  args: {
    guestlist: createMockGuestlist({
      id: "guestlist_long",
      name: "VIP Sponsors, Press, Artists, Production Guests, and Late Access Holds",
      slug: "long-name",
      codePrefix: "LONG",
    }),
  },
};
