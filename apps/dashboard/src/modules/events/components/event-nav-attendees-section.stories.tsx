import { SidebarMenu } from "@runsheet/ui/components/ui/sidebar";
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { EventNavGuestlist } from "@/modules/events/api/use-event-nav-guestlists";
import { EventNavAttendeesSection } from "@/modules/events/components/event-nav-attendees-section";

/** Deterministic guestlists mirroring the spec 0029 sidebar mock. */
const GUESTLISTS: EventNavGuestlist[] = [
  {
    id: "gl-crew",
    name: "Crew",
    slug: "crew",
    color: "#5E6AD2",
    codePrefix: "CRW",
    sortOrder: 0,
    attendeeCount: 88,
  },
  {
    id: "gl-guests",
    name: "Guests",
    slug: "guests",
    color: "#26B5CE",
    codePrefix: "GST",
    sortOrder: 1,
    attendeeCount: 124,
  },
  {
    id: "gl-artists",
    name: "Artists",
    slug: "artists",
    color: "#9B51E0",
    codePrefix: "ART",
    sortOrder: 2,
    attendeeCount: 36,
  },
  {
    id: "gl-press",
    name: "Press",
    slug: "press",
    color: "#EB5757",
    codePrefix: "PRS",
    sortOrder: 3,
    attendeeCount: 12,
  },
  {
    id: "gl-sponsors",
    name: "Sponsors",
    slug: "sponsors",
    color: "#F2994A",
    codePrefix: "SPN",
    sortOrder: 4,
    attendeeCount: 24,
  },
  {
    id: "gl-volunteers",
    name: "Volunteers",
    slug: "volunteers",
    color: "#27AE60",
    codePrefix: "VOL",
    sortOrder: 5,
    attendeeCount: 56,
  },
];

const meta = {
  title: "Dashboard/Events/EventNavAttendeesSection",
  component: EventNavAttendeesSection,
  args: {
    params: { workspaceSlug: "demo", eventSlug: "summer-fest" },
    guestlists: GUESTLISTS,
  },
  decorators: [
    (Story) => (
      <aside className="w-64 rounded-lg border border-sidebar-border bg-sidebar p-2 text-sidebar-foreground">
        <SidebarMenu>
          <Story />
        </SidebarMenu>
      </aside>
    ),
  ],
  parameters: {
    app: { route: "/demo/events/summer-fest/attendees/all" },
    layout: "centered",
  },
} satisfies Meta<typeof EventNavAttendeesSection>;

export default meta;

type Story = StoryObj<typeof meta>;

/** All attendees: the parent row is active and shows the total count (340). */
export const AllAttendees: Story = {};

/** Scoped to one guestlist: that child row is active (Guests, `/attendees/guests`). */
export const GuestlistFiltered: Story = {
  parameters: {
    app: { route: "/demo/events/summer-fest/attendees/guests" },
  },
};

/** No guestlists (loading, or viewer lacks guestlist.view): flat Attendees link. */
export const NoGuestlists: Story = {
  args: { guestlists: [] },
};
