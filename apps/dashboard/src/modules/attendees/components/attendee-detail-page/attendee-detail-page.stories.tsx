import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { AttendeeDetailPage } from "./attendee-detail-page";
import { ATTENDEE_DETAIL_SAMPLE } from "./attendee-detail-page-sample-data";

/**
 * Full-page, static design replica of the approved attendee-detail reference
 * (docs/designs/attendees/detail/attendee-detail.png / .mobile.png). Renders
 * the app shell, sidebar, header, tabs, and all four tab panels from fixed
 * sample data — no API or routing. Verify Desktop and Mobile against the
 * reference screenshots.
 */
const meta = {
  title: "Dashboard/Attendees/AttendeeDetailPage",
  component: AttendeeDetailPage,
  // Stories render the approved static fixture directly (no app routing/data).
  args: { data: ATTENDEE_DETAIL_SAMPLE },
  parameters: {
    layout: "fullscreen",
  },
} satisfies Meta<typeof AttendeeDetailPage>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Desktop two-column overview (matches attendee-detail.png). */
export const Desktop: Story = {
  parameters: {
    viewport: { defaultViewport: "desktopLg" },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("heading", { name: "Lina Brandt", level: 1 }),
    ).toBeVisible();
    await expect(canvas.getByText("AT-1248")).toBeVisible();
    await expect(canvas.getByText("Mainstage Crew")).toBeVisible();
    // Tab bar with counts.
    await expect(
      canvas.getByRole("button", { name: "Overview" }),
    ).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: /Items\s*4/ }),
    ).toBeVisible();
  },
};

/**
 * Mobile single-column stack with the white sticky topbar and bottom action
 * bar (matches attendee-detail.mobile.png). 390px CSS width.
 */
export const Mobile: Story = {
  parameters: {
    viewport: {
      options: {
        mobile390: {
          name: "Mobile 390",
          styles: { width: "390px", height: "100%" },
          type: "mobile",
        },
      },
      defaultViewport: "mobile390",
    },
  },
};

/** Mid breakpoint (768px): two-column collapses to a single column. */
export const Tablet: Story = {
  parameters: {
    viewport: { defaultViewport: "tablet" },
  },
};

/** Items tab — full assigned-items list with the summary line. */
export const ItemsTab: Story = {
  args: { defaultTab: "items" },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/4 assigned · 2 approved/)).toBeVisible();
  },
};

/** Notes tab — composer rest-state plus the single internal note. */
export const NotesTab: Story = {
  args: { defaultTab: "notes" },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
};

/** History tab — full activity timeline. */
export const HistoryTab: Story = {
  args: { defaultTab: "history" },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Attendee record created")).toBeVisible();
  },
};
