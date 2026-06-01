import { SidebarProvider } from "@runsheet/ui/components/ui/sidebar";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import type { PartnerRowActions } from "@/modules/partners/components/partners-list-table";
import { PartnersListView } from "@/modules/partners/components/partners-list-view";
import { DEFAULT_PARTNERS_LIST_SEARCH } from "@/modules/partners/lib/parse-partner-route";
import { countPartnerStatuses } from "@/modules/partners/lib/partner-list-filtering";
import type { PartnerListRow } from "@/modules/partners/lib/partner-row-model";
import { STORYBOOK_ROUTE } from "@/storybook/mocks/data";
import { createMockWorkspace } from "@/storybook/mocks/factories";
import { expectWorkspaceListOnly } from "@/storybook/workspace-pane-assertions";

const PARTNER_PERMISSIONS = [
  "workspace.view",
  "partner.view",
  "partner.create",
  "partner.update",
  "partner.archive",
  "partner.restore",
  "partner.contacts.view",
];

const workspace = createMockWorkspace({
  name: "Runsheet HQ",
  slug: "runsheet-hq",
  permissions: PARTNER_PERMISSIONS,
});

const partnerRows: PartnerListRow[] = [
  {
    id: "ptr_northstar",
    name: "Northstar Artist Agency",
    type: "AGENCY",
    status: "ACTIVE",
    websiteHost: "northstaragency.com",
    website: "https://northstaragency.com",
    emailDomain: "northstaragency.com",
    updatedAt: "2026-05-28T10:00:00.000Z",
    activeContactCount: 2,
    primaryContact: { name: "Mara Lind", role: "Talent Lead" },
  },
  {
    id: "ptr_stagegrid",
    name: "StageGrid Crew",
    type: "CREW_COMPANY",
    status: "ACTIVE",
    websiteHost: "stagegrid.io",
    website: "https://stagegrid.io",
    emailDomain: "stagegrid.io",
    updatedAt: "2026-05-30T05:00:00.000Z",
    activeContactCount: 4,
    primaryContact: { name: "Dev Okonkwo", role: "Crew Chief" },
  },
  {
    id: "ptr_brightline",
    name: "BrightLine Security",
    type: "SECURITY",
    status: "ACTIVE",
    websiteHost: "brightline-sec.com",
    website: "https://brightline-sec.com",
    emailDomain: "brightline-sec.com",
    updatedAt: "2026-05-29T10:00:00.000Z",
    activeContactCount: 2,
    primaryContact: { name: "Renee Cole", role: "Operations Manager" },
  },
  {
    id: "ptr_echopress",
    name: "EchoPress Media",
    type: "PRESS",
    status: "ACTIVE",
    websiteHost: "echopress.media",
    website: "https://echopress.media",
    emailDomain: "echopress.media",
    updatedAt: "2026-04-02T10:00:00.000Z",
    activeContactCount: 2,
    primaryContact: null,
  },
  {
    id: "ptr_greenroom",
    name: "GreenRoom Hospitality",
    type: "HOSPITALITY",
    status: "ACTIVE",
    websiteHost: "greenroomhq.com",
    website: "https://greenroomhq.com",
    emailDomain: "greenroomhq.com",
    updatedAt: "2026-03-28T10:00:00.000Z",
    activeContactCount: 3,
    primaryContact: { name: "Sam Iyer", role: "Hospitality Lead" },
  },
  {
    id: "ptr_archived",
    name: "Vanguard Supplies",
    type: "SUPPLIER",
    status: "ARCHIVED",
    websiteHost: "vanguard-supply.com",
    website: "https://vanguard-supply.com",
    emailDomain: "vanguard-supply.com",
    updatedAt: "2026-02-10T10:00:00.000Z",
    activeContactCount: 1,
    primaryContact: { name: "Earl Berg", role: "Account Manager" },
  },
];

const activeRows = partnerRows.filter((row) => row.status === "ACTIVE");

const rowActions: PartnerRowActions = {
  canEdit: true,
  canArchive: true,
  canRestore: true,
  onViewDetails: fn(),
  onEdit: fn(),
  onArchive: fn(),
  onRestore: fn(),
};

const baseArgs = {
  workspace,
  rows: activeRows,
  totalRowCount: partnerRows.length,
  counts: countPartnerStatuses(partnerRows),
  isInitialLoading: false,
  error: null,
  search: DEFAULT_PARTNERS_LIST_SEARCH,
  selectedRowId: null,
  isFiltered: false,
  canView: true,
  canCreate: true,
  rowActions,
  detailPane: null,
  detailActive: false,
  onSearchChange: fn(),
  onRefetch: fn(),
  onResetFilters: fn(),
  onCreate: fn(),
};

const meta = {
  title: "Dashboard/Partners/PartnersListView",
  component: PartnersListView,
  args: baseArgs,
  decorators: [
    (Story) => (
      <SidebarProvider>
        <Story />
      </SidebarProvider>
    ),
  ],
  parameters: {
    layout: "fullscreen",
    app: {
      route: STORYBOOK_ROUTE,
      workspace,
    },
  },
} satisfies Meta<typeof PartnersListView>;

export default meta;

type Story = StoryObj<typeof meta>;

/** List-only workspace canvas: a single `WorkspaceMain` pane (the partner
 *  detail drawer is a separate route-driven pane, wired in Task 12). */
export const Default: Story = {
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvasElement }) => {
    await expectWorkspaceListOnly(canvasElement);
  },
};

export const Loading: Story = {
  args: {
    rows: [],
    totalRowCount: 0,
    counts: { active: 0, archived: 0, all: 0 },
    isInitialLoading: true,
  },
};

export const Empty: Story = {
  args: {
    rows: [],
    totalRowCount: 0,
    counts: { active: 0, archived: 0, all: 0 },
  },
};

/** Empty list for a viewer who can read partners but lacks `partner.create`:
 *  no in-body CTA, just the borderless centred empty state. */
export const EmptyWithoutCreate: Story = {
  args: {
    workspace: createMockWorkspace({
      name: "Runsheet HQ",
      slug: "runsheet-hq",
      permissions: ["workspace.view", "partner.view", "partner.contacts.view"],
    }),
    canCreate: false,
    rows: [],
    totalRowCount: 0,
    counts: { active: 0, archived: 0, all: 0 },
  },
};

export const FilteredEmpty: Story = {
  args: {
    rows: [],
    totalRowCount: partnerRows.length,
    isFiltered: true,
    search: {
      ...DEFAULT_PARTNERS_LIST_SEARCH,
      search: "festival legal",
    },
  },
};

export const LoadError: Story = {
  args: {
    rows: [],
    error: new globalThis.Error("Network request failed"),
  },
};

/** Viewer lacks `partner.view`: queries are paused upstream and a static
 *  access-limited card replaces the list. The sidebar nav stays visible. */
export const AccessLimited: Story = {
  args: {
    workspace: createMockWorkspace({
      name: "Runsheet HQ",
      slug: "runsheet-hq",
      permissions: ["workspace.view"],
    }),
    canView: false,
    canCreate: false,
    rows: [],
    totalRowCount: 0,
    counts: { active: 0, archived: 0, all: 0 },
  },
};
