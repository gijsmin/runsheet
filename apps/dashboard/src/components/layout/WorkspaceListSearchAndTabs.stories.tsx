import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import { WorkspaceListSearchAndTabs } from "./workspace-list-search-and-tabs";

const filterValues = ["active", "archived", "all"] as const;

const meta = {
  title: "Dashboard/Layout/WorkspaceListSearchAndTabs",
  component: WorkspaceListSearchAndTabs<(typeof filterValues)[number]>,
  args: {
    search: "",
    filter: "active",
    filterValues,
    searchPlaceholder: "Search records",
    filterAriaLabel: "Record filters",
    getFilterLabel: (filter) =>
      filter === "active"
        ? "Active"
        : filter === "archived"
          ? "Archived"
          : "All",
    onSearchChange: fn(),
    onFilterChange: fn(),
  },
  decorators: [
    (Story) => (
      <div className="w-[min(48rem,calc(100vw-2rem))] overflow-hidden rounded-lg border border-border bg-surface">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "centered",
  },
} satisfies Meta<
  typeof WorkspaceListSearchAndTabs<(typeof filterValues)[number]>
>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Active: Story = {
  play: async ({ args, canvas }) => {
    await userEvent.type(canvas.getByPlaceholderText("Search records"), "v");
    await expect(args.onSearchChange).toHaveBeenCalledWith("v");

    await userEvent.click(canvas.getByRole("button", { name: "Archived" }));
    await expect(args.onFilterChange).toHaveBeenCalledWith("archived");
  },
};

export const Searching: Story = {
  args: {
    search: "vip",
  },
};

export const Archived: Story = {
  args: {
    filter: "archived",
  },
};
