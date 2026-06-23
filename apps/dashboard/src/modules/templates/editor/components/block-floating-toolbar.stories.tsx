import { useTranslation } from "@runsheet/i18n";
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Editor } from "@tiptap/react";
import { useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { BlockFloatingToolbar } from "@/modules/templates/editor/components/block-floating-toolbar";
import { buildVariableScopeGroups } from "@/modules/templates/editor/registries/template-variable-catalog";

type StoryArgs = {
  kind: string;
  initialAttrs: Record<string, unknown>;
  onConfigure: () => void;
};

/** Anchors the toolbar to a placeholder "block" (a state-backed callback ref so
 *  it resolves on mount) and edits attributes through a stub editor. */
const StatefulToolbar = ({ kind, initialAttrs, onConfigure }: StoryArgs) => {
  const t = useTranslation();
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const [attrs, setAttrs] = useState(initialAttrs);
  const [open, setOpen] = useState(true);
  const variableCatalog = buildVariableScopeGroups("briefing_page", t);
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
  } as unknown as Editor;

  return (
    <div className="flex min-h-[360px] items-center justify-center p-16">
      <div
        ref={setAnchorEl}
        className="rounded-lg border border-border-2 bg-surface-2 px-6 py-10 text-sm text-text-3"
      >
        Selected block (anchor)
      </div>
      <BlockFloatingToolbar
        editor={editor}
        selected={{ kind, pos: 0, attrs, selectionType: "node" }}
        templateType="briefing_page"
        open={open}
        anchor={() => anchorEl}
        variableCatalog={variableCatalog}
        onDismiss={() => setOpen(false)}
        onConfigure={onConfigure}
        disabled={false}
      />
    </div>
  );
};

const meta = {
  title: "Dashboard/Templates/BlockFloatingToolbar",
  component: StatefulToolbar,
  args: { onConfigure: fn() },
  parameters: { layout: "centered" },
} satisfies Meta<typeof StatefulToolbar>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Callout: a minimal bar with only the tone dropdown — no header or actions. */
export const CalloutSelected: Story = {
  args: { kind: "callout", initialAttrs: { tone: "warning" } },
  play: async () => {
    const body = within(document.body);
    await expect(
      await body.findByRole("toolbar", { name: "Callout options" }),
    ).toBeInTheDocument();
    await expect(body.getByLabelText("Tone")).toBeInTheDocument();
    // Minimal — no header label, no reorder/duplicate/delete actions.
    expect(body.queryByLabelText("Move up")).toBeNull();
    expect(body.queryByLabelText("Delete")).toBeNull();
  },
};

/** Simple block with several inline fields. */
export const ButtonSelected: Story = {
  args: {
    kind: "button",
    initialAttrs: { label: "Submit order", style: "primary", href: "" },
  },
  play: async () => {
    const body = within(document.body);
    await expect(await body.findByText("Button")).toBeInTheDocument();
    await expect(body.getByLabelText("Label")).toBeInTheDocument();
  },
};

/** Complex (render-time) block: summary + badge + Configure, no inline form. */
export const AttendeeTableSelected: Story = {
  args: {
    kind: "attendee_table",
    initialAttrs: {
      columns: ["name", "email", "status"],
      dataSource: "guestlist_attendees",
      renderMode: "row_per_attendee",
      sortBy: "name_asc",
      emptyBehavior: "hide",
    },
  },
  play: async ({ args }) => {
    const body = within(document.body);
    await expect(await body.findByText("Attendee table")).toBeInTheDocument();
    await expect(body.getByText("Resolves at render time")).toBeInTheDocument();
    expect(body.queryByText(/view time/i)).toBeNull();

    await userEvent.click(body.getByRole("button", { name: "Configure" }));
    await expect(args.onConfigure).toHaveBeenCalled();

    await userEvent.keyboard("{Escape}");
    await waitFor(() =>
      expect(body.queryByText("Attendee table")).not.toBeInTheDocument(),
    );
  },
};

/** Inline variable: a combobox to swap the variable, plus delete. */
export const VariableSelected: Story = {
  args: { kind: "variable", initialAttrs: { scope: "event", key: "name" } },
  play: async () => {
    const body = within(document.body);
    await expect(
      await body.findByRole("toolbar", { name: "Variable options" }),
    ).toBeInTheDocument();
    // The combobox shows the current variable's label.
    await expect(body.getByText("Event name")).toBeInTheDocument();
  },
};
