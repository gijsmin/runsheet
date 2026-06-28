import { SidebarProvider } from "@runsheet/ui/components/ui/sidebar";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent } from "storybook/test";
import {
  TEMPLATE_LIST_FIXTURE_ROWS,
  TEMPLATE_STATUS_COUNTS,
  TEMPLATE_TYPE_COUNTS,
} from "./__fixtures__/template-list-fixtures";
import { TemplateListView } from "./template-list-view";

const EMPTY_STATUS_COUNTS = { active: 0, archived: 0 } as const;
const EMPTY_TYPE_COUNTS = {
  all: 0,
  ATTENDEE_EMAIL: 0,
  ORDER_EMAIL: 0,
  BRIEFING_PAGE: 0,
  ORDER_PAGE: 0,
} as const;

const meta = {
  title: "Dashboard/Templates/List/TemplateListView",
  component: TemplateListView,
  parameters: { layout: "fullscreen" },
  args: {
    rows: TEMPLATE_LIST_FIXTURE_ROWS,
    totalCount: 5,
    filteredCount: 5,
    statusFilter: "active",
    typeFilter: "all",
    search: "",
    statusCounts: TEMPLATE_STATUS_COUNTS,
    typeCounts: TEMPLATE_TYPE_COUNTS,
    connectedCount: 2,
    fetching: false,
    hasError: false,
    canManage: true,
    canOpenAssignments: true,
    isMobile: false,
    createSheetOpen: false,
    onSearchChange: fn(),
    onStatusFilterChange: fn(),
    onTypeFilterChange: fn(),
    onClearFilters: fn(),
    onSelect: fn(),
    onCreate: fn(),
    onDuplicate: fn(),
    onArchive: fn(),
    onRestore: fn(),
    onOpenCreateSheet: fn(),
    onCreateSheetOpenChange: fn(),
    onOpenAssignments: fn(),
  },
  decorators: [
    (Story) => (
      <SidebarProvider>
        <div className="flex h-[820px] min-h-0 min-w-0 flex-col overflow-hidden border border-border-1">
          <Story />
        </div>
      </SidebarProvider>
    ),
  ],
} satisfies Meta<typeof TemplateListView>;

export default meta;

type Story = StoryObj<typeof meta>;

export const DesktopList: Story = {
  play: async ({ canvas, args }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: /Artist briefing page/ }),
    );
    await expect(args.onSelect).toHaveBeenCalledWith("tpl-2");
  },
};

export const DesktopCreateMenu: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: /New template/ }));
    await expect(
      await screen.findByRole("menuitem", { name: /Attendee email/ }),
    ).toBeInTheDocument();
  },
};

export const DesktopEmpty: Story = {
  args: {
    rows: [],
    totalCount: 0,
    filteredCount: 0,
    statusCounts: EMPTY_STATUS_COUNTS,
    typeCounts: EMPTY_TYPE_COUNTS,
    connectedCount: 0,
  },
};

export const DesktopNoResults: Story = {
  args: {
    rows: [],
    filteredCount: 0,
    typeFilter: "ORDER_PAGE",
  },
  play: async ({ canvas, args }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: "Clear filters" }),
    );
    await expect(args.onClearFilters).toHaveBeenCalled();
  },
};

export const Loading: Story = { args: { fetching: true } };

export const ReadOnly: Story = {
  args: { canManage: false, canOpenAssignments: false },
};

export const MobileList: Story = {
  args: { isMobile: true },
  parameters: { viewport: { defaultViewport: "mobileLg" } },
};

export const MobileEmpty: Story = {
  args: {
    isMobile: true,
    rows: [],
    totalCount: 0,
    filteredCount: 0,
    statusCounts: EMPTY_STATUS_COUNTS,
    typeCounts: EMPTY_TYPE_COUNTS,
    connectedCount: 0,
  },
  parameters: { viewport: { defaultViewport: "mobileLg" } },
};

export const MobileCreateSheet: Story = {
  args: { isMobile: true, createSheetOpen: true },
  parameters: { viewport: { defaultViewport: "mobileLg" } },
  play: async ({ args }) => {
    await userEvent.click(
      await screen.findByRole("button", { name: /Partner worksheet email/ }),
    );
    await expect(args.onCreate).toHaveBeenCalledWith("ORDER_EMAIL");
  },
};
