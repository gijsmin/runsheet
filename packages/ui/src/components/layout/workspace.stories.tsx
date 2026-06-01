import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor } from "storybook/test";
import { SidebarProvider } from "../ui/sidebar";
import {
  WorkspaceMain,
  WorkspacePaneBody,
  WorkspacePaneFooter,
  WorkspaceRoot,
  WorkspaceSide,
} from "./workspace";
import { WorkspacePaneTopbar } from "./workspace-topbar";

const meta = {
  title: "UI/Layout/WorkspaceRoot",
  component: WorkspaceRoot,
  // Every story supplies its own composition via `render`; this placeholder only
  // satisfies the required `children` prop at the type level.
  args: { children: null },
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <SidebarProvider>
        <Story />
      </SidebarProvider>
    ),
  ],
} satisfies Meta<typeof WorkspaceRoot>;

export default meta;

type Story = StoryObj<typeof meta>;

const SAMPLE_DETAIL_WIDTH = "w-[36rem] xl:w-[42rem]";

const ListItems = () => (
  <ul className="flex flex-col">
    {["Wristband", "Meal voucher", "Parking pass", "Two-way radio"].map(
      (label) => (
        <li
          key={label}
          className="flex h-9 items-center border-border-1 border-b px-4 text-sm"
        >
          {label}
        </li>
      ),
    )}
  </ul>
);

const mainTopbar = (
  <WorkspacePaneTopbar
    showSidebarTrigger
    sidebarTriggerLabel="Open sidebar"
    breadcrumbs={[{ label: "Settings" }, { label: "Items" }]}
    action={
      <button
        type="button"
        className="rounded-md bg-primary px-2.5 py-1 text-primary-foreground text-sm"
      >
        New item
      </button>
    }
  />
);

const detailPane = (
  <WorkspaceSide key="detail" className={SAMPLE_DETAIL_WIDTH}>
    <WorkspacePaneTopbar
      title="VIP Wristband"
      onClose={() => {}}
      closeLabel="Close"
    />
    <WorkspacePaneBody className="p-4 text-sm text-text-2">
      Detail content scrolls here.
    </WorkspacePaneBody>
    <WorkspacePaneFooter className="justify-end">
      <button
        type="button"
        className="rounded-md bg-primary px-2.5 py-1 text-primary-foreground text-sm"
      >
        Save
      </button>
    </WorkspacePaneFooter>
  </WorkspaceSide>
);

const queryPanes = (root: HTMLElement) =>
  Array.from(root.querySelectorAll<HTMLElement>("[data-pane]"));

const expectWorkspaceSideContract = (side: HTMLElement) => {
  expect(side.className).toContain("shrink-0");
  expect(side.className).toContain("bg-sidebar-inset");
  expect(side.className).toContain("overflow-hidden");
};

/** Desktop list-only: a single `<main>` pane, transparent `<div>` root. */
export const ListOnly: Story = {
  parameters: { viewport: { defaultViewport: "desktop" } },
  render: () => (
    <WorkspaceRoot>
      <WorkspaceMain key="main" pane="main" className="flex-1">
        {mainTopbar}
        <WorkspacePaneBody>
          <ListItems />
        </WorkspacePaneBody>
      </WorkspaceMain>
    </WorkspaceRoot>
  ),
  play: async ({ canvasElement }) => {
    const root = canvasElement.querySelector(
      '[data-component="WorkspaceRoot"]',
    );
    expect(root?.tagName).toBe("DIV");
    expect(queryPanes(canvasElement)).toHaveLength(1);
    expect(
      canvasElement.querySelector('[data-component="WorkspaceSide"]'),
    ).toBeNull();
    expect(canvasElement.querySelectorAll("main")).toHaveLength(1);
  },
};

/** Desktop split: a `<main>` list pane plus a complementary `<aside>` detail
 *  pane, both direct children of the root, no nested panes. */
export const Split: Story = {
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  render: () => (
    <WorkspaceRoot>
      <WorkspaceMain key="main" pane="main" className="flex-1">
        {mainTopbar}
        <WorkspacePaneBody>
          <ListItems />
        </WorkspacePaneBody>
      </WorkspaceMain>
      {detailPane}
    </WorkspaceRoot>
  ),
  play: async ({ canvasElement }) => {
    await waitFor(() => {
      expect(queryPanes(canvasElement)).toHaveLength(2);
    });
    expect(
      canvasElement.querySelector(
        '[data-component="WorkspaceRoot"] > main[data-pane="main"]',
      ),
    ).not.toBeNull();
    expect(
      canvasElement.querySelector(
        '[data-component="WorkspaceRoot"] > aside[data-pane="detail"]',
      ),
    ).not.toBeNull();
    expectWorkspaceSideContract(
      canvasElement.querySelector<HTMLElement>(
        '[data-component="WorkspaceSide"]',
      ) as HTMLElement,
    );
    expect(canvasElement.querySelectorAll("main")).toHaveLength(1);
    expect(
      canvasElement.querySelectorAll("[data-pane] [data-pane]"),
    ).toHaveLength(0);
  },
};

/** Desktop split asserting the detail pane stays capped at its fixed width
 *  (`w-[42rem]` = 672px at xl). */
export const SplitWithCappedDetail: Story = {
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  render: () => (
    <WorkspaceRoot>
      <WorkspaceMain key="main" pane="main" className="flex-1">
        {mainTopbar}
        <WorkspacePaneBody>
          <ListItems />
        </WorkspacePaneBody>
      </WorkspaceMain>
      {detailPane}
    </WorkspaceRoot>
  ),
  play: async ({ canvasElement }) => {
    const side = await waitFor(() => {
      const node = canvasElement.querySelector<HTMLElement>(
        '[data-component="WorkspaceSide"]',
      );
      expect(node).not.toBeNull();
      return node as HTMLElement;
    });
    // w-[42rem] = 672px + 8px sub-pixel fudge.
    expect(side.getBoundingClientRect().width).toBeLessThanOrEqual(680);
    expectWorkspaceSideContract(side);
  },
};

/** Mobile list route: exactly one pane, `data-pane="main"`. */
export const MobileMain: Story = {
  parameters: { viewport: { defaultViewport: "mobileLg" } },
  render: () => (
    <WorkspaceRoot>
      <WorkspaceMain key="main" pane="main" className="flex-1">
        {mainTopbar}
        <WorkspacePaneBody>
          <ListItems />
        </WorkspacePaneBody>
      </WorkspaceMain>
    </WorkspaceRoot>
  ),
  play: async ({ canvasElement }) => {
    expect(queryPanes(canvasElement)).toHaveLength(1);
    expect(
      canvasElement
        .querySelector('[data-component="WorkspaceMain"]')
        ?.getAttribute("data-pane"),
    ).toBe("main");
    expect(
      canvasElement.querySelector('[data-component="WorkspaceSide"]'),
    ).toBeNull();
  },
};

/** Mobile detail route: the detail editor becomes the primary content, so the
 *  single pane is a `<main data-pane="detail">` — no `<aside>`. */
export const MobileDetail: Story = {
  parameters: { viewport: { defaultViewport: "mobileLg" } },
  render: () => (
    <WorkspaceRoot>
      <WorkspaceMain key="main" pane="detail" className="flex-1">
        <WorkspacePaneTopbar title="VIP Wristband" />
        <WorkspacePaneBody className="p-4 text-sm text-text-2">
          Detail content for mobile.
        </WorkspacePaneBody>
      </WorkspaceMain>
    </WorkspaceRoot>
  ),
  play: async ({ canvasElement }) => {
    expect(queryPanes(canvasElement)).toHaveLength(1);
    expect(
      canvasElement
        .querySelector('[data-component="WorkspaceMain"]')
        ?.getAttribute("data-pane"),
    ).toBe("detail");
    expect(canvasElement.querySelectorAll("main")).toHaveLength(1);
  },
};

/** `WorkspaceMain` with a topbar (breadcrumbs + action + mobile sidebar
 *  trigger). */
export const MainWithTopbar: Story = {
  parameters: { viewport: { defaultViewport: "desktop" } },
  render: () => (
    <WorkspaceRoot>
      <WorkspaceMain key="main" pane="main" className="flex-1">
        {mainTopbar}
        <WorkspacePaneBody>
          <ListItems />
        </WorkspacePaneBody>
      </WorkspaceMain>
    </WorkspaceRoot>
  ),
};

/** `WorkspaceSide` with a topbar, scrollable body, and a pinned footer. */
export const SideWithFooter: Story = {
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  render: () => (
    <WorkspaceRoot>
      <WorkspaceMain key="main" pane="main" className="flex-1">
        {mainTopbar}
        <WorkspacePaneBody>
          <ListItems />
        </WorkspacePaneBody>
      </WorkspaceMain>
      {detailPane}
    </WorkspaceRoot>
  ),
};
