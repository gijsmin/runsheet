import { SidebarProvider } from "@runsheet/ui/components/ui/sidebar";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import type { CheckInRosterFacets } from "../api/use-check-in-roster";
import type { CheckInActivityEntry } from "../api/use-check-in-session-activity";
import type { CheckInSearch } from "../lib/check-in-search";
import type { CheckInRowView } from "../lib/types";
import { CheckInQueue } from "./check-in-queue";
import type { CheckInDateOption } from "./check-in-date-selector";

const TZ = "Europe/Amsterdam";

const DATES: CheckInDateOption[] = [
  {
    id: "d1",
    name: "Build-up",
    startsAt: "2026-06-18T08:00:00Z",
    isShowDay: false,
  },
  {
    id: "d2",
    name: "Show Day 1",
    startsAt: "2026-06-19T08:00:00Z",
    isShowDay: true,
  },
  {
    id: "d3",
    name: "Show Day 2",
    startsAt: "2026-06-20T08:00:00Z",
    isShowDay: true,
  },
  {
    id: "d4",
    name: "Build-off",
    startsAt: "2026-06-21T08:00:00Z",
    isShowDay: false,
  },
];

const row = (
  over: Partial<CheckInRowView> & Pick<CheckInRowView, "id">,
): CheckInRowView => ({
  displayId: "CRW-1",
  name: "Attendee",
  guestlistName: "Crew",
  guestlistColor: "#5E6AD2",
  status: "APPROVED",
  checkedIn: false,
  checkedInAt: null,
  attendingActiveDate: true,
  muted: false,
  items: { assigned: 0, issued: 0, issuable: 0 },
  remarkCount: 0,
  ...over,
});

const ROWS: CheckInRowView[] = [
  row({
    id: "r1",
    displayId: "GST-37",
    name: "Kofi Silva",
    guestlistName: "Guests",
    guestlistColor: "#2D9CDB",
    status: "PENDING",
    items: { assigned: 2, issued: 0, issuable: 1 },
  }),
  row({
    id: "r2",
    displayId: "CRW-21",
    name: "Noah Jansen",
    items: { assigned: 3, issued: 0, issuable: 3 },
  }),
  row({
    id: "r3",
    displayId: "ART-19",
    name: "Sophie Bakker",
    guestlistName: "Artists",
    guestlistColor: "#E0556B",
    items: { assigned: 1, issued: 0, issuable: 1 },
  }),
  row({
    id: "r4",
    displayId: "VOL-15",
    name: "Daan Meijer",
    guestlistName: "Volunteers",
    guestlistColor: "#00B86C",
    checkedIn: true,
    checkedInAt: "2026-06-20T08:10:00Z",
    items: { assigned: 2, issued: 2, issuable: 0 },
  }),
  row({
    id: "r5",
    displayId: "ART-12",
    name: "Lena Roth",
    guestlistName: "Artists",
    guestlistColor: "#E0556B",
    checkedIn: true,
    checkedInAt: "2026-06-20T07:24:00Z",
    items: { assigned: 3, issued: 3, issuable: 0 },
  }),
  row({
    id: "r6",
    displayId: "CRW-05",
    name: "Mira Chen",
    attendingActiveDate: false,
    muted: true,
  }),
  row({
    id: "r7",
    displayId: "PRS-06",
    name: "Omar Haddad",
    guestlistName: "Press",
    guestlistColor: "#BB6BD9",
    status: "DECLINED",
    muted: true,
  }),
];

const FACETS: CheckInRosterFacets = {
  total: 12,
  checkedIn: 3,
  notCheckedIn: 9,
  issues: 4,
  attending: 10,
  notAttending: 2,
};

const ACTIVITY: CheckInActivityEntry[] = [
  {
    id: "act1",
    kind: "issue",
    at: Date.parse("2026-06-20T08:24:00Z"),
    text: "Daan Meijer · 1× Meal voucher",
  },
];

const search = (over: Partial<CheckInSearch>): CheckInSearch => ({
  date: "d3",
  q: "",
  segment: "all",
  showing: "everyone",
  guestlist: null,
  selected: "r1",
  ...over,
});

const meta = {
  title: "Dashboard/CheckIn/CheckInQueue",
  component: CheckInQueue,
  args: {
    single: false,
    eventName: "Northside Summer Festival",
    dates: DATES,
    activeDateId: "d3",
    activeDateLabel: "Show Day 2",
    timezone: TZ,
    search: search({}),
    onPatch: fn(),
    facets: FACETS,
    guestlists: [
      { id: "g1", name: "Crew" },
      { id: "g2", name: "Artists" },
      { id: "g3", name: "Guests" },
    ],
    rows: ROWS,
    totalCount: 12,
    selectedId: "r1",
    hasNextPage: false,
    loadingMore: false,
    onLoadMore: fn(),
    fetching: false,
    activity: ACTIVITY,
    recentOpen: false,
    onToggleRecent: fn(),
    searchRef: null,
  },
  decorators: [
    (Story) => (
      <SidebarProvider>
        <div className="flex h-[44rem] w-[26rem] max-w-full flex-col overflow-hidden rounded-lg border border-border-1 bg-surface-2">
          <Story />
        </div>
      </SidebarProvider>
    ),
  ],
  parameters: {
    app: { route: "/demo/events/x/check-in" },
    layout: "fullscreen",
    viewport: { defaultViewport: "desktop" },
  },
} satisfies Meta<typeof CheckInQueue>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Multi-date queue: breadcrumb header, date selector, progress, filters, rows. */
export const Default: Story = {};

/** Single-date event: no date selector and no date context in the filter row. */
export const SingleDate: Story = {
  args: {
    single: true,
    dates: [],
    activeDateId: null,
    search: search({ date: null }),
  },
};

/** Mobile width: dense list, sticky header/filters. */
export const Mobile: Story = {
  parameters: { viewport: { defaultViewport: "mobileSm" } },
  decorators: [
    (Story) => (
      <SidebarProvider>
        <div className="flex h-[40rem] w-full flex-col overflow-hidden bg-surface-2">
          <Story />
        </div>
      </SidebarProvider>
    ),
  ],
};
