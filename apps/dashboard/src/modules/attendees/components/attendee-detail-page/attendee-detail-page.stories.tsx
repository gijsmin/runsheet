import {
  SidebarProvider,
} from "@runsheet/ui/components/ui/sidebar";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, waitFor } from "storybook/test";
import {
  AttendeeDetailPage,
  type AttendeeDetailPageProps,
} from "./attendee-detail-page";
import { ATTENDEE_DETAIL_SAMPLE } from "./attendee-detail-page-sample-data";
import { AttendeeDetailPageSidebar } from "./attendee-detail-page-sidebar";

/** Sample with no items / notes / related — exercises the empty-state cards. */
const EMPTY_SECTIONS_SAMPLE: typeof ATTENDEE_DETAIL_SAMPLE = {
  ...ATTENDEE_DETAIL_SAMPLE,
  assignedItems: [],
  notes: [],
  related: [],
};

const buildLongAssignedItem = (index: number) => {
  const template =
    ATTENDEE_DETAIL_SAMPLE.assignedItems[
      index % ATTENDEE_DETAIL_SAMPLE.assignedItems.length
    ];
  if (!template) {
    throw new Error("Attendee detail story fixture requires assigned items");
  }
  return {
    ...template,
    id: `${template.id}-${index}`,
    name: `${template.name} ${index + 1}`,
  };
};

const LONG_ASSIGNED_ITEMS_SAMPLE: typeof ATTENDEE_DETAIL_SAMPLE = {
  ...ATTENDEE_DETAIL_SAMPLE,
  assignedItems: Array.from({ length: 36 }, (_, index) =>
    buildLongAssignedItem(index),
  ),
  summary: ATTENDEE_DETAIL_SAMPLE.summary.map((row) =>
    row.key === "Assigned items" ? { ...row, value: "36" } : row,
  ),
};

const EDITABLE_HEADER_SAMPLE: typeof ATTENDEE_DETAIL_SAMPLE = {
  ...ATTENDEE_DETAIL_SAMPLE,
  attendee: {
    ...ATTENDEE_DETAIL_SAMPLE.attendee,
    name: "Arie Kanarie",
    displayId: "GST-91",
    email: "ariekanarie@gmail.com",
    status: "approved",
    statusLabel: "Approved",
  },
};

const EDITING_STUB = {
  canEditFields: true,
  activeFields: [],
  storedById: new Map(),
  onSaveName: async () => undefined,
  onSaveEmail: async () => undefined,
  onSaveCustomFields: async () => undefined,
  canApprove: false,
  canDecline: false,
  onApprove: async () => undefined,
  onDecline: async () => undefined,
} satisfies NonNullable<AttendeeDetailPageProps["editing"]>;

const STORY_LIST_CONTEXT = {
  backLabel: "Back to Guests",
  position: { index: 2, total: 5, suffix: "matching filters" },
};

const AttendeeDetailStoryFrame = (args: AttendeeDetailPageProps) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  return (
    <div className="grid h-screen overflow-hidden grid-cols-[236px_1fr] bg-sb-bg text-foreground max-lg:h-auto max-lg:min-h-screen max-lg:grid-cols-1 max-lg:overflow-visible">
      <AttendeeDetailPageSidebar open={sidebarOpen} />
      {sidebarOpen ? (
        <button
          type="button"
          aria-label="Close menu"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-[55] hidden bg-black/30 max-lg:block"
        />
      ) : null}
      <AttendeeDetailPage
        {...args}
        listContext={args.listContext ?? STORY_LIST_CONTEXT}
        onRequestMenu={() => setSidebarOpen(true)}
      />
    </div>
  );
};

const AttendeeDetailDashboardShellFrame = (args: AttendeeDetailPageProps) => (
  <SidebarProvider>
    <AttendeeDetailPageSidebar open={false} />
    <div
      data-slot="sidebar-inset"
      className="relative isolate ml-0 flex min-h-0 min-w-0 flex-auto flex-col place-items-stretch overflow-hidden bg-canvas sm:m-2 sm:ml-0 sm:rounded-xl sm:border-[0.5px] sm:border-sidebar-inset-border sm:shadow-sidebar-inset"
    >
      <div className="flex h-11 shrink-0 items-center border-border-1 border-b bg-canvas px-5">
        <span className="font-medium text-text-2 text-xs">Dashboard topbar</span>
      </div>
      <div
        data-component="StoryDashboardContentCanvas"
        className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto px-4 py-0 md:px-7 md:py-7"
      >
        <div className="mx-auto flex min-h-0 w-full max-w-7xl flex-1 flex-col">
          <AttendeeDetailPage
            {...args}
            listContext={args.listContext ?? STORY_LIST_CONTEXT}
          />
        </div>
      </div>
    </div>
  </SidebarProvider>
);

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
  args: { data: ATTENDEE_DETAIL_SAMPLE, listContext: STORY_LIST_CONTEXT },
  render: (args) => <AttendeeDetailStoryFrame {...args} />,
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
      canvas.getByRole("tab", { name: "Overview" }),
    ).toBeVisible();
    await expect(
      canvas.getByRole("tab", { name: /Items\s*4/ }),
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

/** Desktop overflow regression: long items scroll inside the detail body only. */
export const LongAssignedItems: Story = {
  args: { data: LONG_ASSIGNED_ITEMS_SAMPLE, defaultTab: "items" },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvas, canvasElement }) => {
    const heading = canvas.getByRole("heading", {
      name: "Lina Brandt",
      level: 1,
    });
    await expect(heading).toBeVisible();

    const panel = canvasElement.querySelector<HTMLElement>(
      '[data-component="AttendeeDetailPanel"]',
    );
    const scrollBody = canvasElement.querySelector<HTMLElement>(
      '[data-component="AttendeeDetailScrollBody"]',
    );

    await expect(panel).not.toBeNull();
    await expect(scrollBody).not.toBeNull();
    if (!panel || !scrollBody) return;

    await waitFor(async () => {
      await expect(scrollBody.scrollHeight).toBeGreaterThan(
        scrollBody.clientHeight + 100,
      );
    });

    const panelTop = panel.getBoundingClientRect().top;
    const headingTop = heading.getBoundingClientRect().top;
    scrollBody.scrollTop = 360;
    scrollBody.dispatchEvent(new Event("scroll", { bubbles: true }));

    await waitFor(async () => {
      await expect(scrollBody.scrollTop).toBeGreaterThan(0);
    });
    await expect(Math.abs(panel.getBoundingClientRect().top - panelTop)).toBeLessThan(
      1,
    );
    await expect(heading.getBoundingClientRect().top).toBeLessThan(
      headingTop - 100,
    );
  },
};

/** Dashboard shell regression: no second scroll layer outside attendee detail. */
export const DashboardShellLongAssignedItems: Story = {
  args: { data: LONG_ASSIGNED_ITEMS_SAMPLE, defaultTab: "items" },
  render: (args) => <AttendeeDetailDashboardShellFrame {...args} />,
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvas, canvasElement }) => {
    await expect(
      canvas.getByRole("heading", { name: "Lina Brandt", level: 1 }),
    ).toBeVisible();

    const contentCanvas = canvasElement.querySelector<HTMLElement>(
      '[data-component="StoryDashboardContentCanvas"]',
    );
    const shell = canvasElement.querySelector<HTMLElement>(
      '[data-slot="sidebar-wrapper"]',
    );
    const scrollBody = canvasElement.querySelector<HTMLElement>(
      '[data-component="AttendeeDetailScrollBody"]',
    );
    const page = canvasElement.querySelector<HTMLElement>(
      '[data-component="AttendeeDetailPage"]',
    );
    const panel = canvasElement.querySelector<HTMLElement>(
      '[data-component="AttendeeDetailPanel"]',
    );

    await expect(contentCanvas).not.toBeNull();
    await expect(shell).not.toBeNull();
    await expect(scrollBody).not.toBeNull();
    await expect(page).not.toBeNull();
    await expect(panel).not.toBeNull();
    if (!contentCanvas || !shell || !scrollBody || !page || !panel) return;

    await waitFor(async () => {
      await expect(scrollBody.scrollHeight).toBeGreaterThan(
        scrollBody.clientHeight + 100,
      );
    });

    const getStyle = canvasElement.ownerDocument.defaultView?.getComputedStyle;
    await expect(getStyle?.(page).overscrollBehaviorY).toBe("none");
    await expect(getStyle?.(panel).overscrollBehaviorY).toBe("none");
    await expect(getStyle?.(scrollBody).overscrollBehaviorY).toBe("contain");

    await expect(contentCanvas.scrollHeight).toBeLessThanOrEqual(
      contentCanvas.clientHeight + 1,
    );
    await expect(
      canvasElement.ownerDocument.scrollingElement?.scrollHeight ?? 0,
    ).toBeLessThanOrEqual(
      (canvasElement.ownerDocument.scrollingElement?.clientHeight ?? 0) + 1,
    );

    scrollBody.scrollTop = 360;
    scrollBody.dispatchEvent(new Event("scroll", { bubbles: true }));
    await waitFor(async () => {
      await expect(scrollBody.scrollTop).toBeGreaterThan(0);
    });
    await expect(contentCanvas.scrollTop).toBe(0);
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

/** Regression coverage for the editable title/email header geometry. */
export const EditableHeaderResting: Story = {
  args: {
    data: EDITABLE_HEADER_SAMPLE,
    editing: EDITING_STUB,
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
};

/** Regression coverage for the editable title/email header geometry. */
export const EditableHeader: Story = {
  ...EditableHeaderResting,
  play: async ({ canvas, canvasElement }) => {
    await canvasElement.ownerDocument.fonts.ready;
    const email = canvas.getByText("ariekanarie@gmail.com");
    const displayId = canvas.getByText("GST-91");
    const nameTrigger = canvas.getByRole("button", { name: /arie kanarie/i });
    const emailTrigger = canvas.getByRole("button", { name: /edit email/i });
    await expect(email).toBeVisible();
    await waitFor(async () => {
      await expect(nameTrigger.getBoundingClientRect().width).toBeGreaterThan(
        120,
      );
    });
    await expect(email.scrollWidth <= email.clientWidth + 1).toBe(true);

    const emailTextLeft = email.getBoundingClientRect().left;
    const emailTextWidth = email.getBoundingClientRect().width;
    await userEvent.click(emailTrigger);
    const emailInput = canvas.getByDisplayValue(
      "ariekanarie@gmail.com",
    ) as HTMLInputElement;
    await waitFor(async () => {
      await expect(emailInput.scrollLeft).toBeLessThan(1);
    });
    const emailInputStyle =
      canvasElement.ownerDocument.defaultView?.getComputedStyle(emailInput);
    const emailInputContentLeft =
      emailInput.getBoundingClientRect().left +
      Number.parseFloat(emailInputStyle?.paddingLeft ?? "0");
    await expect(Math.abs(emailInputContentLeft - emailTextLeft)).toBeLessThan(
      2,
    );
    await expect(emailInput.getBoundingClientRect().width).toBeGreaterThan(
      emailTextWidth + 16,
    );
    await expect(emailInputStyle?.borderTopWidth).toBe("1px");
    await userEvent.keyboard("{Escape}");
    await waitFor(async () => {
      await expect(
        canvas.getByRole("button", { name: /edit email/i }),
      ).toBeVisible();
    });

    const displayIdLeft = displayId.getBoundingClientRect().left;
    await userEvent.click(nameTrigger);
    await waitFor(async () => {
      await expect(canvas.getByDisplayValue("Arie Kanarie")).toBeVisible();
    });

    const shiftedBy = Math.abs(
      displayId.getBoundingClientRect().left - displayIdLeft,
    );
    await expect(shiftedBy).toBeLessThan(4);
    await expect(email.scrollWidth <= email.clientWidth + 1).toBe(true);
  },
};

/**
 * Overview with empty items / notes / related: each section drops its header
 * add button and renders the empty-state card (muted label + add button) in
 * place of the list.
 */
export const EmptySections: Story = {
  args: { data: EMPTY_SECTIONS_SAMPLE },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No assigned items")).toBeVisible();
    await expect(canvas.getByText("No notes")).toBeVisible();
    await expect(canvas.getByText("No related attendees")).toBeVisible();
    // The add action lives in the card (these labels are unique to the cards;
    // the page header keeps its own "Assign item" quick action).
    await expect(
      canvas.getByRole("button", { name: "Add note" }),
    ).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Add" })).toBeVisible();
  },
};

/** Notes tab with no notes — empty-state card replaces the composer. */
export const EmptyNotesTab: Story = {
  args: { data: EMPTY_SECTIONS_SAMPLE, defaultTab: "notes" },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No notes")).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "Add note" }),
    ).toBeVisible();
  },
};
