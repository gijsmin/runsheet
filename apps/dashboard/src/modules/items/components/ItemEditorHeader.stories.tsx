import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import type { ItemRecord } from "@/modules/items/api/use-item-mutations";
import { ItemEditorHeader } from "@/modules/items/components/item-editor-header";
import type {
  ItemCategory,
  ItemDetailMode,
  ItemIconKey,
} from "@/modules/items/components/types";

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

const editMode = (item: ItemRecord): ItemDetailMode => ({ kind: "edit", item });

type StoryArgs = {
  item: ItemRecord | null;
  draftName: string;
  draftColor: string;
  draftIcon: ItemIconKey;
  draftCategory: ItemCategory;
  summary: string;
  mode: ItemDetailMode;
  canArchive: boolean;
  canRestore: boolean;
};

const StatefulItemEditorHeader = ({
  item,
  draftName,
  draftColor,
  draftIcon,
  draftCategory,
  summary,
  mode,
  canArchive,
  canRestore,
}: StoryArgs) => (
  <ItemEditorHeader
    item={item}
    draftName={draftName}
    draftColor={draftColor}
    draftIcon={draftIcon}
    draftCategory={draftCategory}
    summary={summary}
    mode={mode}
    canArchive={canArchive}
    canRestore={canRestore}
    onArchive={fn()}
    onRestore={fn()}
    onCloseEditor={fn()}
  />
);

const meta = {
  title: "Dashboard/Items/ItemEditorHeader",
  component: StatefulItemEditorHeader,
  args: {
    item: createItem(),
    draftName: "VIP Wristband",
    draftColor: "#5E6AD2",
    draftIcon: "wristband",
    draftCategory: "ACCESS",
    summary: "Attendees · All dates · No limits",
    mode: editMode(createItem()),
    canArchive: true,
    canRestore: true,
  },
  decorators: [
    (Story) => (
      <div className="w-[min(48rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-border-2 bg-surface">
        <Story />
      </div>
    ),
  ],
  parameters: { layout: "centered" },
} satisfies Meta<typeof StatefulItemEditorHeader>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Active: Story = {};

export const Archived: Story = {
  args: {
    item: createItem({ status: "ARCHIVED" }),
    mode: editMode(createItem({ status: "ARCHIVED" })),
  },
};

export const Create: Story = {
  args: {
    item: null,
    draftName: "",
    summary: "Attendees · All dates · No limits",
    mode: { kind: "create" },
  },
};

export const WithLongName: Story = {
  args: {
    item: createItem({
      name: "Artist Guest All-Access Credential With After-Hours Catering and Production Desk Pickup",
    }),
    draftName:
      "Artist Guest All-Access Credential With After-Hours Catering and Production Desk Pickup",
    summary: "Attendees · All dates · No limits",
  },
};
