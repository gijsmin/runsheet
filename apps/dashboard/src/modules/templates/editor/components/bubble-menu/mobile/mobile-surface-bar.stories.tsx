/**
 * MobileSurfaceBar stories — the docked mobile node bar: dynamic block (label +
 * Configure + actions), reorder menu, simple block (no Configure), callout tone,
 * image (Configure opens the BlockConfigSurface Sheet), and the inline variable.
 * Driven through a stub editor at a mobile viewport.
 */
import { useTranslation } from "@runsheet/i18n";
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Editor } from "@tiptap/react";
import { expect, fn, userEvent, within } from "storybook/test";
import { MobileSurfaceBar } from "@/modules/templates/editor/components/bubble-menu/mobile/mobile-surface-bar";
import type { SelectedBlock } from "@/modules/templates/editor/core/editor-state";
import { buildVariableScopeGroups } from "@/modules/templates/editor/registries/template-variable-catalog";

type StoryArgs = {
  selected: SelectedBlock;
  onConfigure: () => void;
  onDismiss: () => void;
};

const stubEditor = {
  chain: () => ({
    focus: () => ({
      updateAttributes: () => ({ run: () => true }),
    }),
  }),
} as unknown as Editor;

const BarHarness = ({ selected, onConfigure, onDismiss }: StoryArgs) => {
  const t = useTranslation();
  return (
    <div className="w-full border-border-1 border-b bg-surface">
      <MobileSurfaceBar
        editor={stubEditor}
        selected={selected}
        variableCatalog={buildVariableScopeGroups("briefing_page", t)}
        onConfigure={onConfigure}
        onDismiss={onDismiss}
        disabled={false}
      />
    </div>
  );
};

const meta = {
  title: "Dashboard/Templates/BubbleMenu/MobileSurfaceBar",
  component: BarHarness,
  args: { onConfigure: fn(), onDismiss: fn() },
  parameters: {
    layout: "fullscreen",
    viewport: { defaultViewport: "mobileLg" },
  },
} satisfies Meta<typeof BarHarness>;

export default meta;

type Story = StoryObj<typeof meta>;

/** System block: label, Configure, more actions, and deselect. Delete is
 *  protected (attendee_table is a required system block, not removable). */
export const AttendeeTableSelected: Story = {
  args: {
    selected: {
      kind: "attendee_table",
      pos: 0,
      attrs: { columns: ["name", "email"] },
      selectionType: "node",
    },
  },
  play: async ({ canvas, args }) => {
    await expect(canvas.getByText("Attendee table")).toBeInTheDocument();
    await expect(canvas.getByLabelText("More actions")).toBeInTheDocument();
    await expect(
      canvas.getByLabelText("Required block — can't be removed"),
    ).toBeInTheDocument();

    await userEvent.click(canvas.getByRole("button", { name: "Configure" }));
    await expect(args.onConfigure).toHaveBeenCalled();

    await userEvent.click(
      canvas.getByRole("button", { name: "Deselect block" }),
    );
    await expect(args.onDismiss).toHaveBeenCalled();
  },
};

/** Reorder lives in the "More actions" menu — opening it reveals Move up/down. */
export const ReorderActionsMenu: Story = {
  args: {
    selected: {
      kind: "attendee_table",
      pos: 0,
      attrs: { columns: ["name", "email"] },
      selectionType: "node",
    },
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByLabelText("More actions"));
    const menu = within(document.body);
    await expect(
      await menu.findByRole("menuitem", { name: "Move up" }),
    ).toBeInTheDocument();
    await expect(
      menu.getByRole("menuitem", { name: "Move down" }),
    ).toBeInTheDocument();
  },
};

/** Simple block without inline fields: no Configure, just actions + deselect. */
export const DividerSelected: Story = {
  args: {
    selected: { kind: "divider", pos: 0, attrs: {}, selectionType: "node" },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Divider")).toBeInTheDocument();
    await expect(
      canvas.queryByRole("button", { name: "Configure" }),
    ).toBeNull();
    await expect(
      canvas.getByRole("button", { name: "Deselect block" }),
    ).toBeInTheDocument();
  },
};

/** Inline variable: the shared change-combobox plus delete and deselect. */
export const VariableSelected: Story = {
  args: {
    selected: {
      kind: "variable",
      pos: 0,
      attrs: { scope: "event", key: "name" },
      selectionType: "node",
    },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("toolbar", { name: "Variable options" }),
    ).toBeInTheDocument();
    await expect(canvas.getByText("Event name")).toBeInTheDocument();
    await expect(canvas.getByLabelText("Delete")).toBeInTheDocument();
  },
};

/** Callout on mobile: the minimal tone-only bar — no Configure, no block actions. */
export const CalloutSelected: Story = {
  args: {
    selected: {
      kind: "callout",
      pos: 0,
      attrs: { tone: "warning" },
      selectionType: "node",
    },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("toolbar", { name: "Callout options" }),
    ).toBeInTheDocument();
    await expect(canvas.getByLabelText("Tone")).toBeInTheDocument();
    await expect(
      canvas.getByRole("button", { name: "Deselect block" }),
    ).toBeInTheDocument();
    // The callout bar carries no move/duplicate/delete actions.
    await expect(canvas.queryByLabelText("Delete")).toBeNull();
  },
};

/** Image on mobile: label + Configure (opens the BlockConfigSurface Sheet) + actions. */
export const ImageSelected: Story = {
  args: {
    selected: {
      kind: "image",
      pos: 0,
      attrs: { fileId: "img-1", widthMode: "normal", alignment: "center" },
      selectionType: "node",
    },
  },
  play: async ({ canvas, args }) => {
    await expect(canvas.getByText("Image")).toBeInTheDocument();
    await userEvent.click(canvas.getByRole("button", { name: "Configure" }));
    await expect(args.onConfigure).toHaveBeenCalled();
  },
};
