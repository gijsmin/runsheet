import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import type {
  CustomFieldRecord,
  GuestlistRecord,
} from "@/modules/guestlists/api/use-guestlists";
import { CustomFieldsTab } from "@/modules/guestlists/components/custom-fields-tab";
import { STORYBOOK_ROUTE } from "@/storybook/mocks/data";
import { createMockGuestlist } from "@/storybook/mocks/factories";

const now = "2026-05-25T10:00:00.000Z";

const archivedField: CustomFieldRecord = {
  id: "field_legacy",
  label: "Legacy badge",
  type: "TEXT",
  required: false,
  sticky: false,
  sortOrder: 99,
  description: null,
  options: null,
  defaultValue: null,
  status: "ARCHIVED",
  createdAt: now,
  updatedAt: now,
} as CustomFieldRecord;

const selectField: CustomFieldRecord = {
  id: "field_tier",
  label: "Tier",
  type: "SELECT",
  required: false,
  sticky: false,
  sortOrder: 1,
  description: null,
  options: [
    { value: "gold", label: "Gold", sortOrder: 0 },
    { value: "silver", label: "Silver", sortOrder: 1 },
  ],
  defaultValue: "gold",
  status: "ACTIVE",
  createdAt: now,
  updatedAt: now,
} as CustomFieldRecord;

const populatedGuestlist: GuestlistRecord = createMockGuestlist({
  customFields: [
    ...createMockGuestlist().customFields,
    selectField,
    archivedField,
  ],
});

const emptyGuestlist = createMockGuestlist({ customFields: [] });
const onlyArchivedGuestlist = createMockGuestlist({
  customFields: [archivedField],
});

const baseArgs = {
  guestlist: populatedGuestlist,
  canRead: true,
  canManage: true,
  customFieldsEnabled: true,
  workspaceSlug: "runsheet",
  showArchived: false,
  onShowArchivedChange: fn(),
  onAddField: fn(),
  onEditField: fn(),
  onArchiveField: fn(),
  onRestoreField: fn(),
  onReorderFields: fn(),
};

const meta = {
  title: "Dashboard/Guestlists/CustomFieldsTab",
  component: CustomFieldsTab,
  args: baseArgs,
  decorators: [
    (Story) => (
      <div className="w-[min(48rem,calc(100vw-2rem))] rounded-xl border border-border bg-surface">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "padded",
    app: { route: STORYBOOK_ROUTE },
  },
} satisfies Meta<typeof CustomFieldsTab>;

export default meta;

type Story = StoryObj<typeof meta>;

export const WithFields: Story = {};

export const Empty: Story = {
  args: { guestlist: emptyGuestlist },
};

export const EmptyWithArchivedAvailable: Story = {
  args: { guestlist: onlyArchivedGuestlist },
};

export const EmptyReadonly: Story = {
  args: { guestlist: emptyGuestlist, canManage: false },
};

export const EmptyCustomFieldsDisabled: Story = {
  args: { guestlist: emptyGuestlist, customFieldsEnabled: false },
};

export const EmptyMobile: Story = {
  args: { guestlist: emptyGuestlist },
  parameters: { viewport: { defaultViewport: "mobileSm" } },
};

export const NoReadAccess: Story = {
  args: { canRead: false },
};
