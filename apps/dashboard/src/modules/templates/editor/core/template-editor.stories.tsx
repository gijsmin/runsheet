import { useTranslation } from "@runsheet/i18n";
import {
  DEFAULT_TEMPLATE_STYLE,
  emptyTemplateDocument,
  extractTemplateMediaFileIds,
  type TemplateDocument,
  type TemplateStyleConfiguration,
  type TemplateType,
} from "@runsheet/validation";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { MOCK_CONDITION_DATA } from "@/modules/templates/editor/__fixtures__/condition-catalog-data";
import {
  allBlockKindsDocument,
  bleedImageDocument,
  conditionalDocument,
  dividerDocument,
  imageDocument,
  imageWithTextDocument,
  linkDocument,
  linkInCalloutDocument,
  MOCK_IMAGE_URLS,
  parkingConditionalDocument,
  sampleBriefingDocument,
} from "@/modules/templates/editor/__fixtures__/template-documents";
import { TemplateEditor } from "@/modules/templates/editor/core/template-editor";
import { buildInsertMenuBlocks } from "@/modules/templates/editor/registries/template-block-registry";
import { buildConditionCatalog } from "@/modules/templates/editor/registries/template-condition-catalog";
import { buildVariableScopeGroups } from "@/modules/templates/editor/registries/template-variable-catalog";

const StatefulEditor = ({
  initialType,
  readOnly,
  initialContent,
  initialStyle,
}: {
  initialType: TemplateType;
  readOnly: boolean;
  initialContent?: TemplateDocument;
  initialStyle?: TemplateStyleConfiguration;
}) => {
  const t = useTranslation();
  const [type, setType] = useState<TemplateType>(initialType);
  const [content, setContent] = useState(
    () => initialContent ?? emptyTemplateDocument(),
  );
  const [style, setStyle] = useState<TemplateStyleConfiguration>(
    initialStyle ?? DEFAULT_TEMPLATE_STYLE,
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
        resolveImageUrl={(id) =>
          extractTemplateMediaFileIds(content).includes(id)
            ? MOCK_IMAGE_URLS[id]
            : undefined
        }
        placeholder={t("templates.editor.canvas.placeholder")}
        typeValue={type}
        typeLocked={false}
        onTypeChange={setType}
        onDocChange={(getDocument) => setContent(getDocument())}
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

/** Escape closes the open contextual node surface (sticky per-identity dismissal)
 *  and returns focus to the editor — the NodeSurfaceBubble keydown path. */
export const SelectedBlockEscapeCloses: Story = {
  args: { initialContent: sampleBriefingDocument },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByText("Bring photo ID."));
    await waitFor(() =>
      expect(
        document.body.querySelector('[aria-label="Callout options"]'),
      ).not.toBeNull(),
    );
    await userEvent.keyboard("{Escape}");
    await waitFor(() =>
      expect(
        document.body.querySelector('[aria-label="Callout options"]'),
      ).toBeNull(),
    );
  },
};

/** Regression: editing a block attr in place must reflect live in its config
 *  control. A same-position `updateAttributes` never re-fires `selectionUpdate`,
 *  so the tone select has to read the live node attrs, not the stale selection
 *  snapshot — picking "Info" must stick, not revert to the prior "Warning". */
export const CalloutToneReflectsEdit: Story = {
  args: { initialContent: sampleBriefingDocument },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByText("Bring photo ID."));
    const toolbar = await waitFor(() => {
      const el = document.body.querySelector('[aria-label="Callout options"]');
      if (!el) throw new Error("callout toolbar did not open");
      return el as HTMLElement;
    });
    const tone = within(toolbar).getByRole("combobox");
    expect(tone.textContent).toMatch(/Warning/);
    await userEvent.click(tone);
    await userEvent.click(
      await within(document.body).findByRole("option", { name: "Info" }),
    );
    await waitFor(() => expect(tone.textContent).toMatch(/Info/));
  },
};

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

/** All briefing_page block kinds in one canvas, for per-kind drag QA + review. */
export const AllBlockKinds: Story = {
  args: { initialContent: allBlockKindsDocument },
};

export const ImageBlock: Story = {
  args: { initialContent: imageDocument },
  play: async ({ canvasElement }) => {
    await waitFor(() =>
      expect(canvasElement.querySelector('img[alt="Crew"]')).not.toBeNull(),
    );
    // Two ids resolve to the mock image; the unresolved id stays a placeholder.
    expect(canvasElement.querySelectorAll("img").length).toBe(2);
  },
};

/** "bleed" width: clicking the image opens the compact bubble (a width
 *  dropdown showing "Stretched"); the first block bleeds over the card padding
 *  via negative margins. Also exercises the click-to-select affordance. */
export const BleedImage: Story = {
  args: { initialContent: bleedImageDocument },
  play: async ({ canvasElement }) => {
    await waitFor(() =>
      expect(
        canvasElement.querySelector('img[alt="Opening banner"]'),
      ).not.toBeNull(),
    );
    // First block bleeds over the top + side padding (negative margins).
    const firstWrapper = canvasElement
      .querySelector('img[alt="Opening banner"]')
      ?.closest<HTMLElement>("[data-node-view-wrapper]");
    expect(firstWrapper?.className).toContain("-mx-[var(--tpl-pad)]");
    expect(firstWrapper?.className).toContain("-mt-[var(--tpl-pad)]");
    // Clicking a bleed image selects it and opens its contextual bubble.
    const mid = canvasElement
      .querySelector('img[alt="Mid banner"]')
      ?.closest<HTMLElement>("[data-node-view-wrapper]");
    if (!mid) throw new Error("mid image node-view wrapper not found");
    await userEvent.click(mid);
    const bar = await waitFor(() => {
      const el = document.body.querySelector('[aria-label="Image options"]');
      if (!el) throw new Error("image bubble did not open on click");
      return el as HTMLElement;
    });
    await expect(
      within(bar).getByRole("combobox", { name: "Width" }),
    ).toHaveTextContent("Stretched");
    // Mid-document bleed is horizontal only (no top/bottom padding offset).
    expect(mid.className).toContain("-mx-[var(--tpl-pad)]");
    expect(mid.className).not.toContain("-mt-[var(--tpl-pad)]");
  },
};

/** Read-only: the image renders but its preview/actions are non-editable. */
export const ImageReadOnly: Story = {
  args: { initialContent: imageDocument, readOnly: true },
  play: async ({ canvasElement }) => {
    await waitFor(() =>
      expect(canvasElement.querySelector('img[alt="Crew"]')).not.toBeNull(),
    );
  },
};

/** Mobile viewport: selecting the image opens its contextual surface (the
 *  docked bar + Configure → Sheet on mobile; the bubble on desktop — both are
 *  labelled "Image options"). The mobile Sheet form is asserted in detail by
 *  BlockConfigSurface's ImageSheet story. */
export const ImageMobile: Story = {
  args: { initialContent: imageDocument },
  parameters: { viewport: { defaultViewport: "mobileLg" } },
  play: async ({ canvasElement }) => {
    await waitFor(() =>
      expect(canvasElement.querySelector('img[alt="Crew"]')).not.toBeNull(),
    );
    const wrapper = canvasElement
      .querySelector('img[alt="Crew"]')
      ?.closest<HTMLElement>("[data-node-view-wrapper]");
    if (!wrapper) throw new Error("image node-view wrapper not found");
    await userEvent.click(wrapper);
    await waitFor(() => {
      if (!document.body.querySelector('[aria-label="Image options"]'))
        throw new Error("image surface did not open");
    });
  },
};

export const LinkBubble: Story = {
  args: { initialContent: linkDocument },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // Select the text, open the link bubble from the toolbar, type a bare domain
    // (normalised to https) and apply — the selection becomes a safe link.
    await userEvent.tripleClick(
      await canvas.findByText("Visit our documentation"),
    );
    await userEvent.click(canvas.getByRole("button", { name: "Link" }));
    const bar = await waitFor(() => {
      const el = document.body.querySelector('[aria-label="Link options"]');
      if (!el) throw new Error("link bubble did not open");
      return el as HTMLElement;
    });
    await userEvent.type(
      within(bar).getByLabelText("Link URL"),
      "example.com{Enter}",
    );
    await waitFor(() =>
      expect(
        canvasElement.querySelector('a[href="https://example.com"]'),
      ).not.toBeNull(),
    );
  },
};

export const LinkKeepsImage: Story = {
  args: { initialContent: imageWithTextDocument },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() =>
      expect(canvasElement.querySelector('img[alt="Banner"]')).not.toBeNull(),
    );
    await userEvent.tripleClick(await canvas.findByText("Link this text"));
    await userEvent.click(canvas.getByRole("button", { name: "Link" }));
    const bar = await waitFor(() => {
      const el = document.body.querySelector('[aria-label="Link options"]');
      if (!el) throw new Error("link bubble did not open");
      return el as HTMLElement;
    });
    await userEvent.type(
      within(bar).getByLabelText("Link URL"),
      "example.com{Enter}",
    );
    await waitFor(() =>
      expect(
        canvasElement.querySelector('a[href="https://example.com"]'),
      ).not.toBeNull(),
    );
    // The image preview must survive — the link must not empty the document.
    expect(canvasElement.querySelector('img[alt="Banner"]')).not.toBeNull();
  },
};

/** No-overlap: a link inside a callout shows ONLY the link menu — the callout's
 *  block toolbar is suppressed while a link mark is active. */
export const LinkInCalloutOnlyLink: Story = {
  args: { initialContent: linkInCalloutDocument },
  play: async ({ canvas }) => {
    // Select the link inside the callout (its paragraph is link-only, so a
    // triple-click selects exactly the linked text → the link mark is active).
    await userEvent.tripleClick(await canvas.findByText("event schedule"));
    await waitFor(() =>
      expect(
        document.body.querySelector('[aria-label="Link options"]'),
      ).not.toBeNull(),
    );
    // The callout's block toolbar must NOT show at the same time.
    expect(
      document.body.querySelector('[aria-label="Callout options"]'),
    ).toBeNull();
  },
};

export const ConditionalBlock: Story = {
  args: { initialContent: conditionalDocument },
};

/** A non-guestlist rule summarizes as "Custom visibility" in the header
 *  "Shown to" control (the raw rule text moved into the detailed dialog). */
export const ConditionalParkingPass: Story = {
  args: { initialContent: parkingConditionalDocument },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByText(/Custom visibility/i),
    ).toBeInTheDocument();
  },
};

/** The visibility "Shown to" picker → Edit detailed visibility opens the builder
 *  surface (empty rule → empty state + Add condition). */
export const ConditionalConfigureDialog: Story = {
  args: { initialContent: conditionalDocument },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: /Shown to/ }));
    const body = within(document.body);
    await userEvent.click(
      await body.findByRole("menuitem", { name: /Edit detailed visibility/ }),
    );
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
    await userEvent.click(canvas.getByRole("button", { name: /Shown to/ }));
    const body = within(document.body);
    await userEvent.click(
      await body.findByRole("menuitem", { name: /Edit detailed visibility/ }),
    );
    await body.findByText("Configure visibility rule");
    await userEvent.click(body.getByRole("button", { name: "Add condition" }));
    await expect(
      await body.findByText("Complete or remove this condition before saving."),
    ).toBeInTheDocument();
  },
};

/** The document card reflects the Layout sliders — Pill corners + Roomy padding.
 *  The styles panel shows semantic step labels only, and there is no
 *  content-width control on the canvas. */
export const LayoutPillRoomy: Story = {
  args: {
    initialStyle: {
      ...DEFAULT_TEMPLATE_STYLE,
      cardRadius: 24,
      paddingDensity: "spacious",
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Corners")).toBeInTheDocument();
    await expect(canvas.getByText("Pill")).toBeInTheDocument();
    await expect(canvas.getByText("Roomy")).toBeInTheDocument();
    expect(canvas.queryByText("Content width")).toBeNull();
  },
};

/** The opposite extreme — Square corners + Compact padding. */
export const LayoutSquareCompact: Story = {
  args: {
    initialStyle: {
      ...DEFAULT_TEMPLATE_STYLE,
      cardRadius: 0,
      paddingDensity: "compact",
    },
  },
};

/** Edge-to-edge ("bleed") images must still reach the card edges when the padding
 *  density changes — the bleed margins read the same `--tpl-pad` variable as the
 *  card, so they track it automatically (here at the roomy/spacious step). */
export const BleedImagesRoomyPadding: Story = {
  args: {
    initialContent: bleedImageDocument,
    initialStyle: { ...DEFAULT_TEMPLATE_STYLE, paddingDensity: "spacious" },
  },
  play: async ({ canvas }) => {
    // The bleed document renders and the panel reflects the roomy padding.
    await expect(
      await canvas.findByText("Edge to edge, mid-document:"),
    ).toBeInTheDocument();
    await expect(canvas.getByText("Roomy")).toBeInTheDocument();
  },
};

// --- Preview width presets per template type / device ------------------------
// Width is a non-editable preset keyed by template type — emails preview at the
// ~600px HTML-email container width, pages progressively wider but still boxed.
// Tablet/mobile are clamped so a device can never preview wider than the type's
// desktop. The numbers live only in invisible `data-*` attributes (read below);
// no px value is ever shown to the user.

/** Reads the invisible preview-width data attributes off the canvas wrapper.
 *  Guarded (no `!`) so a missing wrapper fails loudly instead of silently. */
const readPreviewState = (canvasElement: HTMLElement) => {
  const wrapper = canvasElement.querySelector("[data-preview-width]");
  if (!wrapper) {
    throw new Error("preview wrapper ([data-preview-width]) not found");
  }
  return {
    width: wrapper.getAttribute("data-preview-width"),
    device: wrapper.getAttribute("data-preview-device"),
  };
};

/** Attendee email previews at the ~600px email width on desktop, and the canvas
 *  shows no raw px metadata. */
export const EmailDesktopWidth: Story = {
  args: { initialType: "attendee_email" },
  play: async ({ canvas, canvasElement }) => {
    const { width, device } = readPreviewState(canvasElement);
    expect(device).toBe("desktop");
    expect(width).toBe("600");
    expect(canvas.queryByText(/\d+\s*px/)).toBeNull();
  },
};

/** Order email shares the email width preset. */
export const OrderEmailDesktopWidth: Story = {
  args: { initialType: "order_email" },
  play: async ({ canvasElement }) => {
    const { width, device } = readPreviewState(canvasElement);
    expect(device).toBe("desktop");
    expect(width).toBe("600");
  },
};

/** Briefing page previews a little wider than email. */
export const BriefingDesktopWidth: Story = {
  args: { initialType: "briefing_page" },
  play: async ({ canvasElement }) => {
    const { width, device } = readPreviewState(canvasElement);
    expect(device).toBe("desktop");
    expect(width).toBe("720");
  },
};

/** Order page is the widest preset but still boxed (not a full dashboard page). */
export const OrderPageDesktopWidth: Story = {
  args: { initialType: "order_page" },
  play: async ({ canvasElement }) => {
    const { width, device } = readPreviewState(canvasElement);
    expect(device).toBe("desktop");
    expect(width).toBe("880");
  },
};

/** Regression guard for the original bug: switching an email from desktop to
 *  tablet must NOT widen the preview. Email desktop is 600 and the 768 tablet
 *  preset clamps down to 600, so tablet is never wider than desktop. Pinned to
 *  the desktop viewport so the `md:`-gated device toggle is visible. */
export const EmailTabletNotWiderThanDesktop: Story = {
  args: { initialType: "attendee_email" },
  parameters: { viewport: { defaultViewport: "desktop" } },
  play: async ({ canvas, canvasElement }) => {
    const desktop = readPreviewState(canvasElement);
    expect(desktop.device).toBe("desktop");
    expect(desktop.width).toBe("600");

    await userEvent.click(
      canvas.getByRole("button", { name: "Tablet preview width" }),
    );

    await waitFor(() => {
      const tablet = readPreviewState(canvasElement);
      expect(tablet.device).toBe("tablet");
      expect(Number(tablet.width)).toBeLessThanOrEqual(Number(desktop.width));
      expect(tablet.width).toBe("600");
    });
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
// down) is asserted deterministically in MobileSurfaceBar's `ReorderActionsMenu`
// story; selecting a block through the editor and invoking a move is verified via
// live Playwright + manual QA, because selecting an atom node and the move itself
// need real pointer events / a live editor the component-test runner doesn't
// reproduce (the same limitation as the drag handle above).
