import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import type { TemplateListRow } from "../types";
import {
  TEMPLATE_ARCHIVED_FIXTURE_ROW,
  TEMPLATE_LIST_FIXTURE_ROWS,
} from "./__fixtures__/template-list-fixtures";
import { TemplateTableSurface } from "./template-table-surface";

const LONG_DESCRIPTION_ROWS: readonly TemplateListRow[] = [
  {
    id: "ld-1",
    name: "Arrival & access briefing",
    description: "On-site arrival instructions for crew and invited attendees.",
    type: "BRIEFING_PAGE",
    status: "ACTIVE",
    usedBy: { kind: "none" },
    updatedAt: new Date().toISOString(),
  },
  {
    id: "ld-2",
    name: "Partner merchandise order page",
    description:
      "Page for partners to submit event merchandise or credential requests, with extra notes that run well past the column width.",
    type: "ORDER_PAGE",
    status: "ACTIVE",
    usedBy: { kind: "none" },
    updatedAt: new Date().toISOString(),
  },
  {
    id: "ld-3",
    name: "Attendee confirmation email",
    description:
      "Confirmation email sent after an attendee is added or approved.",
    type: "ATTENDEE_EMAIL",
    status: "ACTIVE",
    usedBy: { kind: "none" },
    updatedAt: new Date().toISOString(),
  },
  {
    id: "ld-4",
    name: "Partner order reminder email",
    description: "Reminder email for partners to complete or review an order.",
    type: "ORDER_EMAIL",
    status: "ACTIVE",
    usedBy: { kind: "none" },
    updatedAt: new Date().toISOString(),
  },
];

const meta = {
  title: "Dashboard/Templates/List/TemplateTableSurface",
  component: TemplateTableSurface,
  parameters: { layout: "fullscreen" },
  args: {
    rows: TEMPLATE_LIST_FIXTURE_ROWS,
    canManage: true,
    onSelect: fn(),
    onDuplicate: fn(),
    onArchive: fn(),
    onRestore: fn(),
  },
  decorators: [
    (Story) => (
      <div className="bg-canvas p-4">
        <div className="overflow-hidden rounded-xl border border-border-1 bg-surface">
          <Story />
        </div>
      </div>
    ),
  ],
} satisfies Meta<typeof TemplateTableSurface>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** Includes an archived row (Restore shows in its kebab). */
export const WithArchived: Story = {
  args: {
    rows: [...TEMPLATE_LIST_FIXTURE_ROWS, TEMPLATE_ARCHIVED_FIXTURE_ROW],
  },
};

/** Varying long descriptions must truncate, not push the later columns out of
 *  alignment across rows. */
export const LongDescriptions: Story = {
  args: { rows: LONG_DESCRIPTION_ROWS },
};

/** Clicking a row's name selects it. */
export const RowNameSelects: Story = {
  play: async ({ canvas, args }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: /Attendee confirmation email/ }),
    );
    await expect(args.onSelect).toHaveBeenCalledWith("tpl-1");
  },
};
