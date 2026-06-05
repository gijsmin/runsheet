import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import type { AttendeeDetailRecord } from "@/modules/attendees/api/use-attendee-detail";
import { AttendeeAccessLimitedState } from "@/modules/attendees/components/attendee-detail-drawer/access-limited-state";
import { AttendeeRemarksTab } from "@/modules/attendees/components/attendee-remarks-tab";

type AttendeeRemark = AttendeeDetailRecord["remarks"][number];

// Fixed "now" so "Today" timestamps render deterministically against the PNGs.
const NOW = new Date("2026-06-15T15:00:00.000Z");

const author = (
  id: string,
  firstName: string,
  lastName: string,
): NonNullable<AttendeeRemark["createdBy"]> => ({
  id,
  email: `${firstName.toLowerCase()}@mainstage.co`,
  firstName,
  lastName,
  language: "EN",
  timezone: "Europe/Berlin",
  emailVerifiedAt: "2026-01-01T00:00:00.000Z",
  googleIdentity: null,
  avatar: null,
  pendingEmailChange: null,
});

const makeRemark = (remark: {
  id: string;
  body: string;
  first: string;
  last: string;
  title: string | null;
  createdAt: string;
  updatedAt?: string;
}): AttendeeRemark => ({
  id: remark.id,
  body: remark.body,
  createdBy: author(`user_${remark.id}`, remark.first, remark.last),
  createdByTitle: remark.title,
  createdAt: remark.createdAt,
  updatedAt: remark.updatedAt ?? remark.createdAt,
});

const ANA = makeRemark({
  id: "ana",
  first: "Ana",
  last: "Reyes",
  title: "Production",
  body: "Dietary confirmed: vegetarian, no nuts. Catering deck notified for all three days — voucher batch already reflects this.",
  createdAt: "2026-06-15T14:08:00.000Z",
});

const DANIEL = makeRemark({
  id: "daniel",
  first: "Daniel",
  last: "Park",
  title: "Credentials",
  body: "Keep her parking together with her brother Marcus (AT-1247) in Lot A — they're arriving in one vehicle on Jun 18 at 09:00.",
  createdAt: "2026-06-13T16:47:00.000Z",
  updatedAt: "2026-06-13T17:10:00.000Z",
});

const JULES = makeRemark({
  id: "jules",
  first: "Jules",
  last: "Renner",
  title: "Access Lead",
  body: "Tier-1 backstage is required — production confirmed she runs stage-left for the headline set. Do not issue a standard crew pass; she needs the VIP credential with riser access.",
  createdAt: "2026-06-14T10:32:00.000Z",
});

const MIA_LONG = makeRemark({
  id: "mia",
  first: "Mia",
  last: "Chen",
  title: "Safety & Ops",
  body: "Heads up for the on-site team: Lina raised a safety concern about last year's stage-left riser. Production has rebuilt it to spec and walked her through the changes during the site visit, so this is resolved — but she asked that only the day-of crew lead contact her directly if anything shifts. Do not route this through the general radio channel; use the ops line. She will be on site from 07:00 each show day and prefers a quick in-person check-in before doors.",
  createdAt: "2026-06-15T09:12:00.000Z",
});

const THREE_REMARKS = [ANA, DANIEL, JULES];

const meta = {
  title: "AttendeeDetail/Remarks",
  component: AttendeeRemarksTab,
  args: {
    remarks: THREE_REMARKS,
    canManage: true,
    now: NOW,
    addRemark: fn(() => Promise.resolve({})),
    updateRemark: fn(() => Promise.resolve({})),
    deleteRemark: fn(() => Promise.resolve({})),
    onChanged: fn(),
  },
  decorators: [
    (Story) => (
      <div className="flex h-[760px] w-[34rem] min-h-0 flex-col border-border-1 border-l bg-canvas">
        <Story />
      </div>
    ),
  ],
  parameters: {
    layout: "fullscreen",
    viewport: { defaultViewport: "desktop" },
    app: {},
  },
} satisfies Meta<typeof AttendeeRemarksTab>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Editable list with composer — matches `notes-list.png`. */
export const EditableList: Story = {
  play: async ({ canvas }) => {
    // The composer is present and "Add remark" is disabled while empty.
    await expect(
      canvas.getByRole("button", { name: "Add remark" }),
    ).toBeDisabled();
    // Author identity, title, and an "Edited" pill render.
    await expect(canvas.getByText("Ana Reyes")).toBeVisible();
    await expect(canvas.getByText("Production")).toBeVisible();
    await expect(canvas.getByText("Edited")).toBeVisible();
  },
};

/** Empty state with "Add the first remark" — matches `list-empty.png`. */
export const Empty: Story = {
  args: { remarks: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No remarks yet")).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "Add the first remark" }),
    ).toBeVisible();
  },
};

/** Read-only viewer: list + read-only notice, no composer — matches `read-only.png`. */
export const ReadOnly: Story = {
  args: { canManage: false },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText("You have read-only access to attendee remarks."),
    ).toBeVisible();
    // No composer textarea and no Add remark action for view-only viewers.
    await expect(canvas.queryByRole("textbox")).toBeNull();
    await expect(
      canvas.queryByRole("button", { name: "Add remark" }),
    ).toBeNull();
  },
};

/** A remark opened into inline edit (Delete · Cancel · Save) — matches `inline-edit.png`. */
export const InlineEdit: Story = {
  play: async ({ canvas }) => {
    // Open edit on the second remark (Daniel Park) via its reveal-on-hover control.
    const [, secondEdit] = canvas.getAllByRole("button", {
      name: "Edit remark",
    });
    if (!secondEdit) throw new Error("expected a second editable remark");
    await userEvent.click(secondEdit);
    // Save and Delete are unique to the edit footer (the composer uses "Add
    // remark"); their presence confirms inline edit opened.
    await expect(canvas.getByRole("button", { name: "Save" })).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Delete" })).toBeVisible();
  },
};

/** Long/multiple remarks with a "Show more" clamp — matches `long-list.png`. */
export const LongList: Story = {
  args: { remarks: [MIA_LONG, ANA, DANIEL, JULES] },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "Show more" }),
    ).toBeVisible();
  },
};

/**
 * Remarks are internal-only: a viewer without `attendee.remarks.view` (and any
 * external/portal viewer, who never reaches this surface) gets the access-limited
 * body instead of remark content — no authors, bodies, counts, or composer.
 */
export const HiddenForExternal: Story = {
  render: () => <AttendeeAccessLimitedState kind="remarks" />,
  play: async ({ canvas }) => {
    await expect(canvas.getByText("You can't view remarks")).toBeVisible();
    await expect(canvas.queryByText("Ana Reyes")).toBeNull();
    await expect(
      canvas.queryByRole("button", { name: "Add remark" }),
    ).toBeNull();
  },
};
