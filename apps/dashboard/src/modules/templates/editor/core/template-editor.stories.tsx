import { useTranslation } from "@runsheet/i18n";
import {
  DEFAULT_TEMPLATE_STYLE,
  emptyTemplateDocument,
  parseTemplateDocument,
  type TemplateDocument,
  type TemplateStyleConfiguration,
  type TemplateType,
} from "@runsheet/validation";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { TemplateEditor } from "@/modules/templates/editor/core/template-editor";
import { buildInsertMenuBlocks } from "@/modules/templates/editor/registries/template-block-registry";
import {
  buildConditionCatalog,
  type ConditionCatalogData,
} from "@/modules/templates/editor/registries/template-condition-catalog";
import { buildVariableScopeGroups } from "@/modules/templates/editor/registries/template-variable-catalog";

/** Deterministic event metadata so the visibility-rule builder is fully
 *  exercisable without a network — items (incl. an `access` credential),
 *  guestlists, and a guestlist custom field. */
const MOCK_CONDITION_DATA: ConditionCatalogData = {
  items: [
    { id: "11111111-1111-4111-8111-111111111111", name: "Parking pass" },
    { id: "22222222-2222-4222-8222-222222222222", name: "Backstage wristband" },
    { id: "33333333-3333-4333-8333-333333333333", name: "Artist wristband" },
  ],
  itemCategories: [
    { value: "ACCESS", label: "Access" },
    { value: "VOUCHER", label: "Voucher" },
  ],
  guestlists: [
    { id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", name: "Artists" },
    { id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", name: "Crew" },
  ],
  customFields: [
    {
      id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
      label: "T-shirt size",
      type: "SELECT",
      options: [
        { value: "s", label: "Small" },
        { value: "m", label: "Medium" },
        { value: "l", label: "Large" },
      ],
    },
  ],
};

/** A briefing document exercising variable pills, a heading, and a dynamic
 *  attendee-table block — so label resolution and placeholder rendering are
 *  visible (the empty story can't show them). */
const sampleBriefingDocument: TemplateDocument = parseTemplateDocument({
  type: "doc",
  version: emptyTemplateDocument().version,
  content: [
    {
      type: "heading",
      attrs: { level: 2 },
      content: [
        { type: "text", text: "Welcome to " },
        { type: "variable", attrs: { scope: "event", key: "name" } },
      ],
    },
    {
      type: "paragraph",
      content: [
        { type: "text", text: "Hi " },
        { type: "variable", attrs: { scope: "attendee", key: "firstName" } },
        { type: "text", text: ", your credential is linked to " },
        { type: "variable", attrs: { scope: "attendee", key: "email" } },
        { type: "text", text: "." },
      ],
    },
    {
      type: "callout",
      attrs: { tone: "warning" },
      content: [
        {
          type: "paragraph",
          content: [{ type: "text", text: "Bring photo ID." }],
        },
      ],
    },
    {
      type: "attendee_table",
      attrs: {
        dataSource: "guestlist_attendees",
        renderMode: "row_per_attendee",
        sortBy: "name_asc",
        columns: ["name", "email", "status"],
        emptyBehavior: "show_message",
      },
    },
  ],
});

const StatefulEditor = ({
  initialType,
  readOnly,
  initialContent,
}: {
  initialType: TemplateType;
  readOnly: boolean;
  initialContent?: TemplateDocument;
}) => {
  const t = useTranslation();
  const [type, setType] = useState<TemplateType>(initialType);
  const [content, setContent] = useState(
    () => initialContent ?? emptyTemplateDocument(),
  );
  const [style, setStyle] = useState<TemplateStyleConfiguration>(
    DEFAULT_TEMPLATE_STYLE,
  );
  return (
    <div className="h-[720px] w-full overflow-hidden border-border-1 border-t bg-surface">
      <TemplateEditor
        templateType={type}
        content={content}
        variableCatalog={buildVariableScopeGroups(type, t)}
        blockRegistry={buildInsertMenuBlocks(type, t)}
        conditionCatalog={buildConditionCatalog(type, MOCK_CONDITION_DATA, t)}
        styleConfiguration={style}
        readOnly={readOnly}
        uploadHandler={async () => undefined}
        placeholder={t("templates.editor.canvas.placeholder")}
        typeValue={type}
        typeLocked={false}
        onTypeChange={setType}
        onChange={setContent}
        onStyleChange={setStyle}
      />
    </div>
  );
};

const meta = {
  title: "Dashboard/Templates/TemplateEditor",
  component: StatefulEditor,
  args: { initialType: "briefing_page", readOnly: false },
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof StatefulEditor>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Empty canvas: the document card and "Start writing…" placeholder, with the
 *  live-style properties panel. */
export const Empty: Story = {};

export const ReadOnly: Story = {
  args: { readOnly: true },
};

/** Document with variable pills (resolved to human labels), a heading, and a
 *  dynamic attendee-table placeholder — exercises label resolution, the
 *  block-type toolbar control, and the in-canvas dynamic block + sample table. */
export const WithContent: Story = {
  args: { initialContent: sampleBriefingDocument },
};

/** A dynamic block's in-canvas "Configure" opens the full configuration surface
 *  (Dialog/Sheet) — not the right panel, which stays on Template styles. */
export const ConfigureDynamicBlock: Story = {
  args: { initialContent: sampleBriefingDocument },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Configure" }));
    const body = within(document.body);
    await expect(
      await body.findByText("Configure Attendee table"),
    ).toBeInTheDocument();
    // The right panel is unaffected — no "Selected block" tab anywhere.
    expect(canvas.queryByText("Selected block")).toBeNull();
  },
};

/** Clicking into a callout opens its contextual popover with inline controls,
 *  without interrupting editing or touching the right panel. */
export const SelectedSimpleBlock: Story = {
  args: { initialContent: sampleBriefingDocument },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByText("Bring photo ID."));
    await waitFor(() =>
      expect(
        document.body.querySelector('[aria-label="Callout options"]'),
      ).not.toBeNull(),
    );
    // Regression guard: the toolbar must STAY open (the old base-ui popover
    // dismissed itself on focus-out). Settle a beat and re-check.
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(
      document.body.querySelector('[aria-label="Callout options"]'),
    ).not.toBeNull();
  },
};

const dividerDocument: TemplateDocument = parseTemplateDocument({
  type: "doc",
  version: emptyTemplateDocument().version,
  content: [
    { type: "paragraph", content: [{ type: "text", text: "Section one." }] },
    { type: "divider" },
    { type: "paragraph", content: [{ type: "text", text: "Section two." }] },
  ],
});

/** The divider used to be near-impossible to click as a 1px line. Clicking its
 *  padded hit band now selects the node and fills the selected state (neutral
 *  band + ring), which the play test asserts via the node-view's ring class. */
export const DividerSelected: Story = {
  args: { initialContent: dividerDocument },
  play: async ({ canvasElement }) => {
    const rule = await waitFor(() => {
      const hr = canvasElement.querySelector("hr");
      if (!hr) throw new Error("divider not rendered");
      return hr;
    });
    const band = rule.closest<HTMLElement>("[data-node-view-wrapper]");
    if (!band) throw new Error("divider node-view wrapper not found");
    await userEvent.click(band);
    await waitFor(() => {
      const selected = canvasElement
        .querySelector("hr")
        ?.closest("[data-node-view-wrapper]");
      expect(selected?.className).toContain("ring-2");
    });
  },
};

// Exercises every briefing_page block kind in one canvas — a reference surface
// for manually drag-reordering each kind and for visual review.
const allBlockKindsDocument: TemplateDocument = parseTemplateDocument({
  type: "doc",
  version: emptyTemplateDocument().version,
  content: [
    {
      type: "heading",
      attrs: { level: 2 },
      content: [{ type: "text", text: "Heading block" }],
    },
    {
      type: "paragraph",
      content: [
        { type: "text", text: "Paragraph with " },
        { type: "variable", attrs: { scope: "attendee", key: "firstName" } },
      ],
    },
    {
      type: "callout",
      attrs: { tone: "info" },
      content: [
        {
          type: "paragraph",
          content: [{ type: "text", text: "Callout body stays editable." }],
        },
      ],
    },
    { type: "button", attrs: { label: "Primary action", style: "primary" } },
    { type: "divider" },
    {
      type: "image",
      attrs: { fileId: "11111111-1111-4111-8111-111111111111", alt: "Image" },
    },
    {
      type: "file_download",
      attrs: {
        fileId: "22222222-2222-4222-8222-222222222222",
        label: "Download",
      },
    },
    {
      type: "map_link",
      attrs: { href: "https://maps.example.com", label: "Map" },
    },
    {
      type: "attendee_table",
      attrs: {
        dataSource: "guestlist_attendees",
        renderMode: "row_per_attendee",
        sortBy: "name_asc",
        columns: ["name", "email", "status"],
        emptyBehavior: "show_message",
      },
    },
  ],
});

/** All briefing_page block kinds in one canvas, for per-kind drag QA + review. */
export const AllBlockKinds: Story = {
  args: { initialContent: allBlockKindsDocument },
};

/** A conditional ("visibility rule") container wrapping ordinary blocks — the
 *  tinted box with a header summarising when it shows; the body stays editable. */
const conditionalDocument: TemplateDocument = parseTemplateDocument({
  type: "doc",
  version: emptyTemplateDocument().version,
  content: [
    {
      type: "heading",
      attrs: { level: 2 },
      content: [{ type: "text", text: "Arrival & access briefing" }],
    },
    {
      type: "paragraph",
      content: [
        { type: "text", text: "Welcome — please read before you travel." },
      ],
    },
    {
      type: "conditional_content",
      attrs: { version: 1, logic: "all", conditions: [] },
      content: [
        {
          type: "callout",
          attrs: { tone: "info" },
          content: [
            {
              type: "paragraph",
              content: [
                {
                  type: "text",
                  text: "Parking is in lot B. Show the QR code at the barrier.",
                },
              ],
            },
          ],
        },
        {
          type: "paragraph",
          content: [{ type: "text", text: "Spaces are not reserved." }],
        },
      ],
    },
    {
      type: "paragraph",
      content: [
        { type: "text", text: "What to bring: photo ID and confirmation." },
      ],
    },
  ],
});

export const ConditionalBlock: Story = {
  args: { initialContent: conditionalDocument },
};

/** A visibility rule with a real condition — the in-canvas header summarises it
 *  ("Item has Parking pass") using the resolved catalog, exercising end-to-end
 *  label resolution from a stored item reference. */
const parkingConditionalDocument: TemplateDocument = parseTemplateDocument({
  type: "doc",
  version: emptyTemplateDocument().version,
  content: [
    {
      type: "conditional_content",
      attrs: {
        version: 1,
        logic: "all",
        conditions: [
          {
            source: "assignedItems",
            field: "item",
            operator: "has_assigned_item",
            value: { kind: "id", id: "11111111-1111-4111-8111-111111111111" },
          },
        ],
      },
      content: [
        {
          type: "paragraph",
          content: [{ type: "text", text: "Your parking is in lot B." }],
        },
      ],
    },
  ],
});

/** The in-canvas header resolves a stored item reference to its name. */
export const ConditionalParkingPass: Story = {
  args: { initialContent: parkingConditionalDocument },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByText(/Item has Parking pass/i),
    ).toBeInTheDocument();
  },
};

/** Clicking the visibility rule's Configure opens the builder surface (empty
 *  rule → empty state + Add condition). */
export const ConditionalConfigureDialog: Story = {
  args: { initialContent: conditionalDocument },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Configure" }));
    const body = within(document.body);
    await expect(
      await body.findByText("Configure visibility rule"),
    ).toBeInTheDocument();
    await expect(
      body.getByRole("button", { name: "Add condition" }),
    ).toBeInTheDocument();
  },
};

/** Adding a condition leaves an unfinished row, which warns and is NOT
 *  serialized until completed (local draft rows). */
export const ConditionalIncompleteWarning: Story = {
  args: { initialContent: conditionalDocument },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Configure" }));
    const body = within(document.body);
    await body.findByText("Configure visibility rule");
    await userEvent.click(body.getByRole("button", { name: "Add condition" }));
    await expect(
      await body.findByText("Complete or remove this condition before saving."),
    ).toBeInTheDocument();
  },
};

// The drag handle's hover-reveal, drag-reorder, drop-position line, and "hidden
// while a config surface is open" behaviors are verified via live Playwright +
// manual QA — the Tiptap handle only enters the DOM on real pointer movement,
// which the component-test runner's synthetic events don't reproduce.
// `AllBlockKinds` is the deterministic smoke test that the editor renders every
// kind with the handle wired and unbroken.

// Block reorder moved off the visible arrows into the toolbar's "More actions"
// menu (transaction-based, no setContent). The menu's structure (Move up / Move
// down) is asserted deterministically in BlockContextBar's `ReorderActionsMenu`
// story; selecting a block through the editor and invoking a move is verified via
// live Playwright + manual QA, because selecting an atom node and the move itself
// need real pointer events / a live editor the component-test runner doesn't
// reproduce (the same limitation as the drag handle above).
