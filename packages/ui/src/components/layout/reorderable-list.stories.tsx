import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import {
  DragHandle,
  ReorderableItem,
  ReorderableList,
} from "./reorderable-list";

const fields = [
  { id: "name", label: "Full name", type: "Text" },
  { id: "email", label: "Email address", type: "Email" },
  { id: "company", label: "Company", type: "Text" },
  { id: "dietary", label: "Dietary needs", type: "Select" },
];

const Row = ({
  label,
  type,
  dragging,
}: {
  label: string;
  type: string;
  dragging?: boolean;
}) => (
  <ReorderableItem dragging={dragging}>
    <DragHandle aria-label={`Reorder ${label}`} />
    <div className="flex min-w-0 flex-1 items-baseline justify-between gap-3">
      <span className="truncate font-medium text-foreground text-sm">
        {label}
      </span>
      <span className="shrink-0 text-muted-foreground text-xs">{type}</span>
    </div>
  </ReorderableItem>
);

const meta = {
  title: "UI/Layout/ReorderableList",
  component: ReorderableList,
  parameters: {
    layout: "centered",
  },
  decorators: [
    (Story) => (
      <div className="w-[min(26rem,calc(100vw-2rem))]">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ReorderableList>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: (args) => (
    <ReorderableList {...args}>
      {fields.map((field) => (
        <Row key={field.id} label={field.label} type={field.type} />
      ))}
    </ReorderableList>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("button", { name: "Reorder Full name" }),
    ).toBeInTheDocument();
  },
};

export const Dragging: Story = {
  render: (args) => (
    <ReorderableList {...args}>
      <Row label="Full name" type="Text" />
      <Row label="Email address" type="Email" dragging />
      <Row label="Company" type="Text" />
    </ReorderableList>
  ),
};
