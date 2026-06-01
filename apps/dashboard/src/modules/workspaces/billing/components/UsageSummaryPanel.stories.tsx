import type { Meta, StoryObj } from "@storybook/react-vite";
import type { WorkspaceBillingUsageRecord } from "@/modules/workspaces/billing/api/use-workspace-billing-usage";
import { UsageSummaryPanel } from "@/modules/workspaces/billing/components/usage-summary-panel";
import { buildUsageLimitRows } from "@/modules/workspaces/billing/lib/usage-limit-rows";
import { createMockWorkspaceBillingUsage } from "@/storybook/mocks/factories";

const rowsFor = (
  overrides: Partial<WorkspaceBillingUsageRecord> = {},
  options: Parameters<typeof buildUsageLimitRows>[1] = {},
) => buildUsageLimitRows(createMockWorkspaceBillingUsage(overrides), options);

const meta = {
  title: "Dashboard/Billing/UsageSummaryPanel",
  component: UsageSummaryPanel,
  args: {
    rows: rowsFor(),
    usagePeriodStart: "2026-05-01T00:00:00.000Z",
  },
  decorators: [
    (Story) => (
      <div className="w-[min(54rem,calc(100vw-2rem))]">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof UsageSummaryPanel>;

export default meta;

type Story = StoryObj<typeof meta>;

export const DefaultUsage: Story = {};

export const NearLimit: Story = {
  args: {
    rows: rowsFor({
      activeEventsUsed: 4,
      activeEventsLimit: 5,
      largestEventAttendeesUsed: 760,
      attendeesPerEventLimit: 1_000,
    }),
  },
};

export const AtLimit: Story = {
  args: {
    rows: rowsFor({
      activeEventsUsed: 5,
      activeEventsLimit: 5,
      workspaceUsersUsed: 25,
      workspaceUsersLimit: 25,
    }),
  },
};

export const OverLimit: Story = {
  args: {
    rows: rowsFor(
      {
        largestEventName: "Northstar Spring Gala Main Floor",
        largestEventAttendeesUsed: 1_120,
        attendeesPerEventLimit: 1_000,
        largestEventPartnerOrdersUsed: 125,
        partnerOrdersPerEventLimit: 100,
      },
      { showOverLimitOrdersHelper: true },
    ),
  },
};

export const Unlimited: Story = {
  args: {
    rows: rowsFor({
      activeEventsLimit: null,
      attendeesPerEventLimit: null,
      guestlistsPerEventLimit: null,
      partnerOrdersPerEventLimit: null,
      workspaceUsersLimit: null,
    }),
  },
};

export const NoUsageYet: Story = {
  args: {
    rows: rowsFor({
      largestEventName: null,
      activeEventsUsed: 0,
      largestEventAttendeesUsed: 0,
      largestEventGuestlistsUsed: 0,
      largestEventPartnerOrdersUsed: 0,
      workspaceUsersUsed: 0,
    }),
    usagePeriodStart: null,
  },
};

export const WithComparePlansLink: Story = {
  args: {
    workspaceSlug: "demo",
  },
  parameters: {
    app: {
      route: "/demo/settings/billing",
    },
  },
};
