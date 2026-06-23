import { useTranslation } from "@runsheet/i18n";
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Editor } from "@tiptap/react";
import { useMemo, useState } from "react";
import { expect, userEvent, within } from "storybook/test";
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

/** Adds guestlist custom fields (one per type family) so the builder can expand
 *  the `attendee.customField` source — the shape the live route now maps in via
 *  `toConditionCustomFields`. */
const MOCK_CUSTOM_FIELD_DATA: ConditionCatalogData = {
  ...MOCK_CONDITION_DATA,
  customFields: [
    {
      id: "cf-meal",
      label: "Meal preference",
      type: "SELECT",
      options: [
        { value: "vegetarian", label: "Vegetarian" },
        { value: "meat", label: "Meat" },
      ],
    },
    {
      id: "cf-vip",
      label: "VIP guest",
      type: "CHECKBOX",
      options: [],
    },
    {
      id: "cf-shirt",
      label: "T-shirt size",
      type: "MULTI_SELECT",
      options: [
        { value: "s", label: "Small" },
        { value: "l", label: "Large" },
      ],
    },
    {
      id: "cf-notes",
      label: "Dietary notes",
      type: "TEXT",
      options: [],
    },
  ],
};

const ARTISTS_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

/** SELECT custom field, `equals` one of its options. */
const CUSTOM_FIELD_MEAL = {
  source: "attendee.customField",
  field: "cf-meal",
  operator: "equals",
  value: { kind: "enum", value: "vegetarian" },
};
/** CHECKBOX custom field, `equals` the synthesized Checked/Unchecked operand. */
const CUSTOM_FIELD_VIP = {
  source: "attendee.customField",
  field: "cf-vip",
  operator: "equals",
  value: { kind: "enum", value: "true" },
};
/** MULTI_SELECT custom field, `includes` one of its options. */
const CUSTOM_FIELD_SHIRT = {
  source: "attendee.customField",
  field: "cf-shirt",
  operator: "includes",
  value: { kind: "enum", value: "s" },
};
/** TEXT custom field, free-text `equals`. */
const CUSTOM_FIELD_NOTES = {
  source: "attendee.customField",
  field: "cf-notes",
  operator: "equals",
  value: { kind: "text", text: "no nuts" },
};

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
  data = MOCK_CONDITION_DATA,
}: {
  conditions: unknown[];
  logic?: "all" | "any";
  data?: ConditionCatalogData;
}) => {
  const t = useTranslation();
  const [open, setOpen] = useState(true);
  const catalog = useMemo(
    () => buildConditionCatalog("briefing_page", data, t),
    [data, t],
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

/** Mobile bottom-sheet layout — stacked condition rows (field/operator/value
 *  full-width), full-width segmented control, and full-width Cancel/Done.
 *  Preview at a phone viewport to render the Sheet variant. */
export const Mobile: Story = {
  args: { conditions: [STATUS_APPROVED, CATEGORY_ACCESS, GUESTLIST_ARTISTS] },
  globals: { viewport: { value: "mobileLg", isRotated: false } },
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

/** Guestlist custom fields expand the `attendee.customField` source: a SELECT
 *  resolves its options, a CHECKBOX offers Checked/Unchecked, a MULTI_SELECT
 *  uses `includes`, and a TEXT field takes free text. Opening the field picker
 *  shows the "Custom field" group the live route now populates. */
export const CustomFields: Story = {
  args: {
    data: MOCK_CUSTOM_FIELD_DATA,
    conditions: [
      CUSTOM_FIELD_MEAL,
      CUSTOM_FIELD_VIP,
      CUSTOM_FIELD_SHIRT,
      CUSTOM_FIELD_NOTES,
    ],
  },
  play: async () => {
    const body = within(document.body);

    // Each custom field resolves through the catalog, so its label renders in
    // the field combobox (proving the source is no longer empty in the editor).
    const fieldText = body
      .getAllByRole("combobox", { name: "Condition field" })
      .map((combo) => combo.textContent)
      .join("|");
    expect(fieldText).toMatch(/Meal preference/);
    expect(fieldText).toMatch(/VIP guest/);
    expect(fieldText).toMatch(/T-shirt size/);
    expect(fieldText).toMatch(/Dietary notes/);

    // Type-appropriate value rendering: SELECT/CHECKBOX/MULTI_SELECT operands.
    const valueText = body
      .getAllByRole("combobox", { name: "Condition value" })
      .map((combo) => combo.textContent)
      .join("|");
    expect(valueText).toMatch(/Vegetarian/); // SELECT option
    expect(valueText).toMatch(/Checked/); // CHECKBOX → synthesized operand
    expect(valueText).toMatch(/Small/); // MULTI_SELECT option
    // TEXT custom field renders a free-text input, not a dropdown.
    expect(body.getByDisplayValue("no nuts")).toBeInTheDocument();

    // MULTI_SELECT keeps its `includes` operator.
    const operatorText = body
      .getAllByRole("combobox", { name: "Condition operator" })
      .map((combo) => combo.textContent)
      .join("|");
    expect(operatorText).toMatch(/includes/);

    // Opening the first field picker surfaces the "Custom field" source group
    // with every custom field as a selectable option. The dialog portals to
    // document.body, so the trigger and listbox are queried from there.
    const [firstField] = body.getAllByRole("combobox", {
      name: "Condition field",
    });
    if (firstField) await userEvent.click(firstField);
    expect(
      await body.findByRole("option", { name: "VIP guest" }),
    ).toBeVisible();
    expect(body.getAllByText("Custom field").length).toBeGreaterThan(0);
  },
};
