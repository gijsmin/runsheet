import { SidebarProvider } from "@runsheet/ui/components/ui/sidebar";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent } from "storybook/test";
import type { BriefingAssignmentRow } from "../../lib/briefing-assignment-rows";
import { BriefingAssignmentMatrix } from "./briefing-assignment-matrix";

const TEMPLATES = [
  { id: "tpl-1", name: "Artist briefing" },
  { id: "tpl-2", name: "Crew briefing" },
  { id: "tpl-3", name: "Press briefing" },
];

const ROW_ARTISTS: BriefingAssignmentRow = {
  guestlistId: "gl-1",
  guestlistName: "Artists",
  state: "use-template",
  templateId: "tpl-1",
  templateName: "Artist briefing",
};
const ROW_CREW: BriefingAssignmentRow = {
  guestlistId: "gl-2",
  guestlistName: "Crew",
  state: "disabled",
  templateId: null,
  templateName: null,
};
const ROW_PRESS: BriefingAssignmentRow = {
  guestlistId: "gl-3",
  guestlistName: "Press",
  state: "not-set",
  templateId: null,
  templateName: null,
};

const ROWS: BriefingAssignmentRow[] = [ROW_ARTISTS, ROW_CREW, ROW_PRESS];

const meta = {
  title: "Dashboard/Templates/Assignments/BriefingAssignmentMatrix",
  component: BriefingAssignmentMatrix,
  parameters: { layout: "fullscreen" },
  args: {
    rows: ROWS,
    templates: TEMPLATES,
    canManage: true,
    fetching: false,
    hasError: false,
    pending: false,
    backHref: "/acme/events/summer-fest/templates",
    onSelect: fn(),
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
} satisfies Meta<typeof BriefingAssignmentMatrix>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Populated: Story = {
  play: async ({ canvas }) => {
    // The three resolved states are all visible on their rows.
    await expect(canvas.getByText("Artists")).toBeInTheDocument();
    await expect(canvas.getByText("Crew")).toBeInTheDocument();
    await expect(canvas.getByText("Press")).toBeInTheDocument();
    // The event-default row is rendered and shows its Off badge.
    await expect(canvas.getByText("Event default")).toBeInTheDocument();
    await expect(canvas.getByText("Off")).toBeInTheDocument();
  },
};

export const SelectTemplate: Story = {
  play: async ({ canvas, args }) => {
    await userEvent.click(
      canvas.getByRole("combobox", {
        name: /Briefing page for Press/,
      }),
    );
    await userEvent.click(
      await screen.findByRole("option", { name: "Crew briefing" }),
    );
    await expect(args.onSelect).toHaveBeenCalledWith(ROW_PRESS, "tpl-2");
  },
};

export const Empty: Story = {
  args: { rows: [] },
  play: async ({ canvas }) => {
    // Event-default row still renders; guestlist empty state is shown.
    await expect(canvas.getByText("Event default")).toBeInTheDocument();
    await expect(canvas.getByText("No guestlists yet")).toBeInTheDocument();
  },
};

export const NoActiveTemplates: Story = {
  args: { templates: [] },
};

export const ReadOnly: Story = {
  args: { canManage: false },
};

export const Loading: Story = {
  args: { fetching: true },
};

export const ErrorState: Story = {
  args: { hasError: true },
};

export const Mobile: Story = {
  parameters: { viewport: { defaultViewport: "mobileLg" } },
};
