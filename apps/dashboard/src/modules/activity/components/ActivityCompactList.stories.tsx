import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { ActivityCompactList } from "@/modules/activity/components/activity-compact-list";
import type { ActivityRowForDisplay } from "@/modules/activity/lib/activity-feed";

/**
 * Scoped, card-sized activity list — the variant the attendee Overview
 * "Latest history" card uses. Rows are already scoped to one attendee/event, so
 * the per-row attendee + event chips are hidden; the actor name and the parsed
 * label still read meaningfully (e.g. "approved Meal voucher · Show Day 1").
 */
const createRow = (
  overrides: Partial<ActivityRowForDisplay> & { id: string },
): ActivityRowForDisplay & { id: string } => ({
  type: "assigned_item.approved",
  summary: null,
  actorLabel: "Jonas Marik",
  actorType: "user",
  actorUserId: null,
  actorUser: null,
  eventId: null,
  event: null,
  targetType: "assigned_item",
  targetId: "ai-1",
  metadata: {},
  createdAt: "2026-03-14T14:32:00.000Z",
  ...overrides,
});

const rows = [
  createRow({
    id: "c-wristband",
    type: "assigned_item.created",
    metadata: {
      item_name: "Backstage wristband",
      quantity: 1,
      status: "approved",
    },
    createdAt: "2026-03-14T14:32:00.000Z",
  }),
  createRow({
    id: "c-meal",
    type: "assigned_item.approved",
    metadata: {
      item_name: "Meal voucher",
      event_date_label: "Show Day 1",
      quantity: 1,
    },
    createdAt: "2026-03-13T11:05:00.000Z",
  }),
  createRow({
    id: "c-drink",
    type: "assigned_item.removed",
    metadata: {
      item_name: "Drink Tokens",
      event_date_label: "Show Day 2",
      quantity: 1,
    },
    createdAt: "2026-03-13T10:40:00.000Z",
  }),
  createRow({
    id: "c-approved",
    type: "attendee.approved",
    summary: "Lina Brandt",
    targetType: "attendee",
    targetId: "att-1",
    metadata: {},
    createdAt: "2026-03-12T09:14:00.000Z",
  }),
] satisfies (ActivityRowForDisplay & { id: string })[];

const meta = {
  title: "Dashboard/Workspace Activity/ActivityCompactList",
  component: ActivityCompactList,
  args: {
    rows,
    workspaceSlug: "demo",
    // The Overview "Latest history" card uses the `compact` density; it already
    // hides the per-row attendee/event chips, so no explicit hide flags needed.
    density: "compact",
  },
  decorators: [
    (Story) => (
      <div className="w-75 overflow-hidden rounded-lg border border-border-1 bg-card">
        <Story />
      </div>
    ),
  ],
  parameters: {
    app: { route: "/demo/activity" },
    layout: "centered",
  },
} satisfies Meta<typeof ActivityCompactList>;

export default meta;

type Story = StoryObj<typeof meta>;

export const LatestHistory: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // Parsed, meaningful labels (not generic dot-only text).
    await expect(canvas.getByText("Meal voucher · Show Day 1")).toBeVisible();
    await expect(canvas.getByText("Drink Tokens · Show Day 2")).toBeVisible();
    // Actor name resolves from the row without any actor-option lookup.
    await expect(canvas.getAllByText("Jonas Marik").length).toBeGreaterThan(0);
  },
};

export const Empty: Story = {
  args: { rows: [] },
};
