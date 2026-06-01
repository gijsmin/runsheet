import { WorkspacePaneBody } from "@runsheet/ui/components/layout/workspace";
import { WorkspacePaneTopbar } from "@runsheet/ui/components/layout/workspace-topbar";
import { SidebarProvider } from "@runsheet/ui/components/ui/sidebar";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  expectWorkspaceListOnly,
  expectWorkspaceMobileDetail,
  expectWorkspaceSplit,
} from "@/storybook/workspace-pane-assertions";
import { WorkspaceDetailLayout } from "./workspace-detail-layout";

const detailWidth = "w-[36rem] xl:w-[42rem]";

const mainPane = (
  <>
    <WorkspacePaneTopbar
      showSidebarTrigger
      sidebarTriggerLabel="Open sidebar"
      breadcrumbs={[{ label: "Settings" }, { label: "Records" }]}
    />
    <WorkspacePaneBody className="p-4">List pane</WorkspacePaneBody>
  </>
);

const detailPane = (
  <>
    <WorkspacePaneTopbar title="Detail" onClose={() => {}} closeLabel="Close" />
    <WorkspacePaneBody className="p-4">Detail pane</WorkspacePaneBody>
  </>
);

const meta = {
  title: "Dashboard/Layout/WorkspaceDetailLayout",
  component: WorkspaceDetailLayout,
  args: {
    mainPane,
    detailPane,
    detailActive: true,
    sideClassName: detailWidth,
  },
  decorators: [
    (Story) => (
      <SidebarProvider>
        <Story />
      </SidebarProvider>
    ),
  ],
  parameters: {
    layout: "fullscreen",
  },
} satisfies Meta<typeof WorkspaceDetailLayout>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Split: Story = {
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvasElement }) => {
    await expectWorkspaceSplit(canvasElement);
  },
};

export const IntegratedSplit: Story = {
  args: {
    rootClassName:
      "gap-0 bg-canvas sm:p-2 md:gap-0 md:p-2 [&>[data-component=WorkspaceMain]]:sm:rounded-r-none [&>[data-component=WorkspaceMain]]:sm:border-r-0 [&>[data-component=WorkspaceSide]]:sm:rounded-l-none",
    sideClassName: "w-[30rem] xl:w-[34rem]",
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvasElement }) => {
    await expectWorkspaceSplit(canvasElement);
  },
};

export const ListOnly: Story = {
  args: {
    detailActive: false,
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvasElement }) => {
    await expectWorkspaceListOnly(canvasElement);
  },
};

export const MobileDetail: Story = {
  parameters: { viewport: { defaultViewport: "mobileLg" } },
  play: async ({ canvasElement }) => {
    await expectWorkspaceMobileDetail(canvasElement);
  },
};
