import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Editor } from "@tiptap/react";
import { useState } from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import { BlockConfigSurface } from "@/modules/templates/editor/components/block-config-surface";

type StoryArgs = {
  kind: string;
  initialAttrs: Record<string, unknown>;
  onOpenChange: (open: boolean) => void;
};

/** Drives attribute edits through a stub editor; the surface stays open so the
 *  full form is visible for review. `onOpenChange` is a spy for the Done action. */
const StatefulSurface = ({ kind, initialAttrs, onOpenChange }: StoryArgs) => {
  const [attrs, setAttrs] = useState(initialAttrs);
  const editor = {
    chain: () => ({
      focus: () => ({
        updateAttributes: (_kind: string, patch: Record<string, unknown>) => ({
          run: () => {
            setAttrs((current) => ({ ...current, ...patch }));
            return true;
          },
        }),
      }),
    }),
    view: { dom: document.body },
  } as unknown as Editor;

  return (
    <BlockConfigSurface
      editor={editor}
      selected={{ kind, pos: 0, attrs, selectionType: "node" }}
      templateType="briefing_page"
      uploadHandler={async () => "11111111-1111-4111-8111-111111111111"}
      open
      onOpenChange={onOpenChange}
      disabled={false}
    />
  );
};

const attendeeTableArgs = {
  kind: "attendee_table",
  initialAttrs: {
    columns: ["name", "email", "status"],
    dataSource: "guestlist_attendees",
    renderMode: "row_per_attendee",
    sortBy: "name_asc",
    emptyBehavior: "show_message",
  },
};

const meta = {
  title: "Dashboard/Templates/BlockConfigSurface",
  component: StatefulSurface,
  args: { onOpenChange: fn() },
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof StatefulSurface>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Title, render-time description, the four sections, and Done are present in
 *  both surfaces — asserted here so the test is independent of viewport. */
const assertSharedContent = async (args: StoryArgs) => {
  const body = within(document.body);
  await expect(
    await body.findByText("Configure Attendee table"),
  ).toBeInTheDocument();
  await expect(
    body.getByText("Rows resolve when rendered."),
  ).toBeInTheDocument();
  expect(body.queryByText(/view time/i)).toBeNull();
  for (const section of ["Source", "Render", "Columns", "Empty state"]) {
    await expect(body.getByText(section)).toBeInTheDocument();
  }
  await userEvent.click(body.getByRole("button", { name: "Done" }));
  await expect(args.onOpenChange).toHaveBeenCalledWith(false);
};

/** Desktop: centered Dialog. */
export const AttendeeTableDialog: Story = {
  args: attendeeTableArgs,
  play: async ({ args }) => assertSharedContent(args),
};

/** Mobile: bottom Sheet (same form content). */
export const AttendeeTableSheet: Story = {
  args: attendeeTableArgs,
  parameters: { viewport: { defaultViewport: "mobileLg" } },
  play: async ({ args }) => assertSharedContent(args),
};

/** Image on mobile: the compact image controls as a labelled Sheet form (the
 *  desktop home is the inline bubble) — width dropdown, alignment, alt, replace. */
export const ImageSheet: Story = {
  args: {
    kind: "image",
    initialAttrs: {
      fileId: "11111111-1111-4111-8111-111111111111",
      widthMode: "normal",
      alt: "Crew",
    },
  },
  parameters: { viewport: { defaultViewport: "mobileLg" } },
  play: async () => {
    const body = within(document.body);
    await expect(await body.findByText("Configure Image")).toBeInTheDocument();
    await expect(
      body.getByRole("combobox", { name: "Width" }),
    ).toBeInTheDocument();
    await expect(body.getByLabelText("Alt text")).toBeInTheDocument();
    await expect(
      body.getByRole("button", { name: "Replace image" }),
    ).toBeInTheDocument();
  },
};
