import { useTranslation } from "@runsheet/i18n";
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Editor } from "@tiptap/react";
import { expect, fn, userEvent, within } from "storybook/test";
import { BlockContextBar } from "@/modules/templates/editor/components/block-context-bar";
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
      <BlockContextBar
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
  title: "Dashboard/Templates/BlockContextBar",
  component: BarHarness,
  args: { onConfigure: fn(), onDismiss: fn() },
  parameters: {
    layout: "fullscreen",
    viewport: { defaultViewport: "mobileLg" },
  },
} satisfies Meta<typeof BarHarness>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Dynamic block: label, Configure, move/duplicate/delete, and deselect. */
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
    // Reorder now lives in the "More actions" menu (arrows removed); Delete
    // stays inline.
    await expect(canvas.getByLabelText("More actions")).toBeInTheDocument();
    await expect(canvas.getByLabelText("Delete")).toBeInTheDocument();

    await userEvent.click(canvas.getByRole("button", { name: "Configure" }));
    await expect(args.onConfigure).toHaveBeenCalled();

    await userEvent.click(
      canvas.getByRole("button", { name: "Deselect block" }),
    );
    await expect(args.onDismiss).toHaveBeenCalled();
  },
};

/** Reorder lives in the "More actions" menu — the keyboard/AT path now that the
 *  drag handle is the primary (pointer) reorder affordance. Opening the menu
 *  reveals Move up / Move down (the move itself is exercised by live/manual QA,
 *  since it needs a live editor the bar harness stub doesn't provide). */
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

/** Inline variable: the change-combobox plus delete and deselect. */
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
    // The combobox shows the current variable's label.
    await expect(canvas.getByText("Event name")).toBeInTheDocument();
    await expect(canvas.getByLabelText("Delete")).toBeInTheDocument();
  },
};
