import { useTranslation } from "@runsheet/i18n";
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Editor } from "@tiptap/react";
import { useMemo, useState } from "react";
import { expect, within } from "storybook/test";
import { ConfigureVisibilityRuleDialog } from "@/modules/templates/editor/components/configure-visibility-rule-dialog";
import type { SelectedBlock } from "@/modules/templates/editor/core/editor-state";
import {
  buildConditionCatalog,
  type ConditionCatalogData,
} from "@/modules/templates/editor/registries/template-condition-catalog";

/** Deterministic event metadata so the builder renders without a network. */
const MOCK_CONDITION_DATA: ConditionCatalogData = {
  items: [
    { id: "11111111-1111-4111-8111-111111111111", name: "Parking pass" },
    { id: "22222222-2222-4222-8222-222222222222", name: "Backstage wristband" },
  ],
  itemCategories: [
    { value: "ACCESS", label: "Access" },
    { value: "VOUCHER", label: "Voucher" },
  ],
  guestlists: [
    { id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", name: "Artists" },
    { id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", name: "Crew" },
  ],
  customFields: [],
};

const ARTISTS_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

const STATUS_APPROVED = {
  source: "attendee",
  field: "status",
  operator: "equals",
  value: { kind: "enum", value: "APPROVED" },
};
const CATEGORY_ACCESS = {
  source: "assignedItems",
  field: "category",
  operator: "has_any_assigned_item",
  value: { kind: "enum", value: "ACCESS" },
};
const GUESTLIST_ARTISTS = {
  source: "guestlist",
  field: "id",
  operator: "equals",
  value: { kind: "id", id: ARTISTS_ID },
};

/** A no-op editor: the builder commits via `editor.chain().command().run()` and
 *  reads `editor.view.dom` for return-focus — both are stubbed so the dialog's
 *  local draft state drives the UI without a live ProseMirror instance. */
const mockEditor = (() => {
  const chain = { command: () => chain, run: () => true };
  return {
    chain: () => chain,
    view: { dom: document.body },
  } as unknown as Editor;
})();

const selectedWith = (
  conditions: unknown[],
  logic: "all" | "any",
): SelectedBlock => ({
  kind: "conditional_content",
  pos: 0,
  selectionType: "node",
  attrs: { version: 1, logic, conditions },
});

const Harness = ({
  conditions,
  logic = "all",
}: {
  conditions: unknown[];
  logic?: "all" | "any";
}) => {
  const t = useTranslation();
  const [open, setOpen] = useState(true);
  const catalog = useMemo(
    () => buildConditionCatalog("briefing_page", MOCK_CONDITION_DATA, t),
    [t],
  );
  return (
    <div className="h-[640px] w-full bg-surface-2">
      <ConfigureVisibilityRuleDialog
        editor={mockEditor}
        selected={selectedWith(conditions, logic)}
        catalog={catalog}
        open={open}
        onOpenChange={setOpen}
        disabled={false}
      />
    </div>
  );
};

const meta = {
  title: "Dashboard/Templates/ConfigureVisibilityRuleDialog",
  component: Harness,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof Harness>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Three complete conditions, Match all — the reference design. */
export const Complete: Story = {
  args: { conditions: [STATUS_APPROVED, CATEGORY_ACCESS, GUESTLIST_ARTISTS] },
  play: async () => {
    const body = within(document.body);
    expect(
      body.getAllByRole("combobox", { name: "Condition field" }),
    ).toHaveLength(3);
    expect(body.getAllByText("AND")).toHaveLength(2);
    expect(await body.findByText(/Visible when/)).toBeInTheDocument();
    expect(body.getByRole("button", { name: "Done" })).toBeEnabled();
  },
};

/** No conditions — empty state, Always shown, Done enabled. */
export const Empty: Story = {
  args: { conditions: [] },
  play: async () => {
    const body = within(document.body);
    expect(await body.findByText("No conditions yet")).toBeInTheDocument();
    expect(body.getAllByText("Always shown").length).toBeGreaterThan(0);
    expect(body.getByRole("button", { name: "Done" })).toBeEnabled();
  },
};

/** A row with a chosen field but no value — amber row, warning, Done disabled. */
export const Incomplete: Story = {
  args: {
    conditions: [
      STATUS_APPROVED,
      { ...CATEGORY_ACCESS, value: { kind: "enum", value: "" } },
      GUESTLIST_ARTISTS,
    ],
  },
  play: async () => {
    const body = within(document.body);
    expect(await body.findByText("Select value")).toBeInTheDocument();
    expect(
      body.getByText("Complete or remove this condition before saving."),
    ).toBeInTheDocument();
    expect(body.getByRole("button", { name: "Done" })).toBeDisabled();
  },
};

/** Match any — connectors and summary switch to OR. */
export const MatchAny: Story = {
  args: {
    conditions: [STATUS_APPROVED, CATEGORY_ACCESS, GUESTLIST_ARTISTS],
    logic: "any",
  },
  play: async () => {
    const body = within(document.body);
    expect(body.getAllByText("OR")).toHaveLength(2);
  },
};

/** An assigned-item list operand (has any of) renders as a compact multi-select
 *  dropdown — a single combobox showing the chosen items, not an inline list. */
export const ItemMultiSelect: Story = {
  args: {
    conditions: [
      {
        source: "assignedItems",
        field: "item",
        operator: "has_any_assigned_item",
        value: {
          kind: "idList",
          ids: [
            "11111111-1111-4111-8111-111111111111",
            "22222222-2222-4222-8222-222222222222",
          ],
        },
      },
    ],
  },
  play: async () => {
    const body = within(document.body);
    const valueCombo = body.getByRole("combobox", { name: "Condition value" });
    expect(valueCombo).toBeInTheDocument();
    expect(valueCombo.textContent).toMatch(/Parking pass/);
    expect(valueCombo.textContent).toMatch(/Backstage wristband/);
  },
};
