import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn, userEvent, within } from "storybook/test";
import type { CustomFieldRecord } from "@/modules/guestlists/api/use-guestlists";
import { CustomFieldDrawer } from "@/modules/guestlists/components/custom-field-drawer";

const now = "2026-05-25T10:00:00.000Z";

const textField: CustomFieldRecord = {
  id: "field_company",
  label: "Company",
  type: "TEXT",
  required: true,
  sticky: true,
  sortOrder: 0,
  description: "Company or sponsor organization.",
  options: null,
  defaultValue: null,
  status: "ACTIVE",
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

const multiSelectField: CustomFieldRecord = {
  id: "field_dietary",
  label: "Dietary",
  type: "MULTI_SELECT",
  required: false,
  sticky: false,
  sortOrder: 2,
  description: null,
  options: [
    { value: "vegetarian", label: "Vegetarian", sortOrder: 0 },
    { value: "vegan", label: "Vegan", sortOrder: 1 },
    { value: "gluten_free", label: "Gluten free", sortOrder: 2 },
  ],
  defaultValue: ["vegetarian"],
  status: "ACTIVE",
  createdAt: now,
  updatedAt: now,
} as CustomFieldRecord;

const baseArgs = {
  mode: { kind: "create" as const },
  canManage: true,
  onClose: fn(),
  onCreate: fn(),
  onUpdate: fn(),
  onArchive: fn(),
  onRestore: fn(),
};

const meta = {
  title: "Dashboard/Guestlists/CustomFieldDrawer",
  component: CustomFieldDrawer,
  args: baseArgs,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof CustomFieldDrawer>;

export default meta;

type Story = StoryObj<typeof meta>;

export const CreateText: Story = {};

export const CreateSelect: Story = {
  args: {
    mode: { kind: "create" },
  },
  play: async () => {
    const body = within(document.body);
    const typeSelect = await body.findByLabelText(/Field type/i);
    await userEvent.selectOptions(typeSelect, "SELECT");
  },
};

export const EditTextField: Story = {
  args: {
    mode: { kind: "edit", field: textField },
  },
};

export const EditSelectField: Story = {
  args: {
    mode: { kind: "edit", field: selectField },
  },
};

export const EditMultiSelectField: Story = {
  args: {
    mode: { kind: "edit", field: multiSelectField },
  },
};

export const Readonly: Story = {
  args: {
    mode: { kind: "edit", field: textField },
    canManage: false,
  },
};
