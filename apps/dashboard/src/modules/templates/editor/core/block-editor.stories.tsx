import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  createDefaultDocument,
  DEFAULT_TEMPLATE_STYLE,
  type TemplateDocument,
  type TemplateStyleConfiguration,
  type TemplateType,
} from "@runsheet/validation";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { EyeIcon, MoreHorizontalIcon, Sun } from "lucide-react";
import { useState } from "react";
import { expect, screen, userEvent, waitFor } from "storybook/test";
import { TemplateSaveBar } from "@/modules/templates/components/save-bar";
import { MOCK_CONDITION_DATA } from "@/modules/templates/editor/__fixtures__/condition-catalog-data";
import { sampleBriefingDocument } from "@/modules/templates/editor/__fixtures__/template-documents";
import { MobileEditorHeader } from "@/modules/templates/editor/components/mobile/mobile-editor-header";
import { MobileSaveBar } from "@/modules/templates/editor/components/mobile/mobile-save-bar";
import { TemplateEditorHeader } from "@/modules/templates/editor/components/template-editor-header";
import { BlockEditor } from "@/modules/templates/editor/core/block-editor";
import { buildConditionCatalog } from "@/modules/templates/editor/registries/template-condition-catalog";
import { buildVariableScopeGroups } from "@/modules/templates/editor/registries/template-variable-catalog";

/**
 * The v3 mock's template style (indigo accent on lavender, 13px corners, 16px
 * corners) — the briefing + email PNGs are all authored in this style, so the
 * stories adopt it as their default to compare like-for-like. The product
 * default (`DEFAULT_TEMPLATE_STYLE`, teal) is unchanged; the custom-theme story
 * overrides to the green/cream mock instead. Components never hardcode a colour —
 * every accent-driven element resolves from these tokens.
 */
const V3_STYLE: TemplateStyleConfiguration = {
  ...DEFAULT_TEMPLATE_STYLE,
  pageBackground: "#F4F1FA",
  contentBackground: "#FFFFFF",
  accentColor: "#5E6AD2",
  textColor: "#1C1C1D",
  borderColor: "#E7E5E2",
  cardRadius: 13,
};

const EVENT_HEADER_PREVIEW = {
  title: "Upclose 2026",
  location: "Spaarnwoude event terrain",
  date: "16-17 May 2026",
};

const StatefulBlockEditor = ({
  initialType,
  readOnly = false,
  initialContent,
  initialSubject,
  initialStyle,
  chrome,
  desktopChrome,
  resolveImageUrl,
}: {
  initialType: TemplateType;
  readOnly?: boolean;
  initialContent?: TemplateDocument;
  initialSubject?: string;
  /** Seed a non-default template style (custom-theme story). */
  initialStyle?: TemplateStyleConfiguration;
  /** When set, renders the demo mobile chrome (header / action bar / save bar). */
  chrome?: { title: string; unsavedCount: number };
  /** When set, renders the full desktop chrome (header / action-row right /
   *  floating save pill) so the editor can be verified against the v3 designs. */
  desktopChrome?: { title: string; description: string };
  resolveImageUrl?: ((fileId: string) => string | undefined) | undefined;
}) => {
  const t = useTranslation();
  const [style, setStyle] = useState<TemplateStyleConfiguration>(
    initialStyle ?? V3_STYLE,
  );
  const [subject, setSubject] = useState(initialSubject ?? "");
  const desktopActions = desktopChrome ? (
    <>
      <Button type="button" size="sm" variant="ghost">
        <EyeIcon className="size-4" data-icon="inline-start" />
        {t("templates.actions.previewAs")}
      </Button>
      <Button
        type="button"
        size="sm"
        variant="outline"
        aria-pressed
        className="border-primary text-primary hover:text-primary"
      >
        <Sun className="size-4" data-icon="inline-start" />
        {t("templates.properties.title")}
      </Button>
      <Button
        type="button"
        size="icon-sm"
        variant="ghost"
        aria-label={t("templates.actions.more")}
      >
        <MoreHorizontalIcon className="size-4" />
      </Button>
    </>
  ) : undefined;
  return (
    <div className="flex h-[760px] w-full flex-col overflow-hidden border-border-1 border-t bg-surface">
      <BlockEditor
        templateType={initialType}
        content={initialContent ?? createDefaultDocument(initialType)}
        variableCatalog={buildVariableScopeGroups(initialType, t)}
        conditionCatalog={buildConditionCatalog(
          initialType,
          MOCK_CONDITION_DATA,
          t,
        )}
        attendeeDetailsCustomFields={MOCK_CONDITION_DATA.customFields}
        styleConfiguration={style}
        readOnly={readOnly}
        saveBarVisible={(chrome?.unsavedCount ?? 0) > 0}
        uploadHandler={async () => undefined}
        resolveImageUrl={resolveImageUrl}
        placeholder={t("templates.editor.canvas.placeholder")}
        typeValue={initialType}
        typeLocked
        onTypeChange={() => undefined}
        onDocChange={() => undefined}
        onStyleChange={setStyle}
        eventHeaderPreview={EVENT_HEADER_PREVIEW}
        subject={subject}
        onSubjectChange={setSubject}
        mobileActionBar={chrome ? true : undefined}
        header={
          desktopChrome ? (
            <TemplateEditorHeader
              isNew={false}
              readOnly={false}
              name={desktopChrome.title}
              description={desktopChrome.description}
              type={initialType}
              status="active"
              onNameChange={() => undefined}
              onDescriptionChange={() => undefined}
              actions={desktopActions}
            />
          ) : chrome ? (
            <MobileEditorHeader
              title={chrome.title}
              typeLabel={t(`templates.types.${initialType}`)}
              unsaved={chrome.unsavedCount > 0}
            />
          ) : undefined
        }
        footer={
          desktopChrome ? (
            <TemplateSaveBar
              state="dirty"
              canSave
              unsavedCount={2}
              onCancel={() => undefined}
              onSave={() => undefined}
            />
          ) : chrome ? (
            <MobileSaveBar
              state={chrome.unsavedCount > 0 ? "dirty" : "idle"}
              canSave
              unsavedCount={chrome.unsavedCount}
            />
          ) : undefined
        }
      />
    </div>
  );
};

const meta = {
  title: "Templates/Editor/BlockEditor",
  component: StatefulBlockEditor,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof StatefulBlockEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Briefing: Story = {
  args: {
    initialType: "briefing_page",
    initialContent: sampleBriefingDocument,
  },
  play: async ({ canvas }) => {
    // Flat fixture normalizes to the section model: required cards flow into the
    // editable sections in one continuous list — no group labels (v3).
    await expect(canvas.getByText("Event header")).toBeInTheDocument();
    await expect(
      canvas.queryByText("System · required"),
    ).not.toBeInTheDocument();
  },
};

export const AttendeeEmail: Story = {
  args: {
    initialType: "attendee_email",
    initialSubject: "You're confirmed for {{ event.name }}",
  },
  play: async ({ canvas }) => {
    // Subject is a first-class card at the top of the email canvas, with a
    // variable chip preview.
    await expect(canvas.getByText("Subject")).toBeInTheDocument();
    await expect(canvas.getByText("Event name")).toBeInTheDocument();
    // The default attendee email body: titled Intro / Footer & instructions
    // sections around the required confirmation button.
    await expect(canvas.getByText("Intro")).toBeInTheDocument();
    await expect(canvas.getByText("Confirmation button")).toBeInTheDocument();
    await expect(canvas.getByText("Footer & instructions")).toBeInTheDocument();
  },
};

export const EmailSubjectRequired: Story = {
  args: { initialType: "attendee_email", initialSubject: "" },
  play: async ({ canvas }) => {
    // A blank subject is the invalid/required state (save validation lives in
    // the form; the card surfaces the requirement).
    await expect(canvas.getByText("Subject")).toBeInTheDocument();
    await expect(
      canvas.getByText("A subject is required for attendee emails."),
    ).toBeInTheDocument();
  },
};

export const EmailSubjectEditing: Story = {
  args: { initialType: "attendee_email", initialSubject: "" },
  play: async ({ canvas }) => {
    // The subject is an always-editable single-line rich field (a contenteditable
    // textbox), not an <input>, so assert on its text content.
    const field = canvas.getByRole("textbox", { name: "Subject" });
    await userEvent.type(field, "Welcome aboard");
    await expect(field).toHaveTextContent("Welcome aboard");
    // Typing a subject clears the required state.
    await expect(
      canvas.queryByText("A subject is required for attendee emails."),
    ).not.toBeInTheDocument();
  },
};

export const EmailSubjectInsertVariable: Story = {
  args: { initialType: "attendee_email", initialSubject: "Hi " },
  play: async ({ canvas }) => {
    // Inserting a variable via "+ Variable" drops an inline pill (its catalog
    // label) at the caret; the persisted string stays `{{ scope.key }}` but the
    // field never shows the raw token.
    await userEvent.click(canvas.getByRole("button", { name: "Variable" }));
    await userEvent.click(await screen.findByText("Event name"));
    await expect(await canvas.findByText("Event name")).toBeInTheDocument();
    await waitFor(() =>
      expect(
        screen.queryByRole("dialog", { name: "Insert variable" }),
      ).not.toBeInTheDocument(),
    );
    await expect(
      canvas.queryByText("{{ event.name }}"),
    ).not.toBeInTheDocument();
  },
};

export const EmailSubjectInlinePills: Story = {
  args: {
    initialType: "attendee_email",
    initialSubject: "You're confirmed for {{ event.name }}",
  },
  play: async ({ canvas }) => {
    // Idle subject renders inline variable pills (no raw token visible).
    await expect(canvas.getByText("Event name")).toBeInTheDocument();
    await expect(
      canvas.queryByText("{{ event.name }}"),
    ).not.toBeInTheDocument();
  },
};

export const EmailConfirmationButtonSelected: Story = {
  args: { initialType: "attendee_email" },
  play: async ({ canvas }) => {
    // Selecting the required confirmation button opens the action-button panel:
    // presentation is editable, the action is locked, and it can't be removed.
    await userEvent.click(canvas.getByText("Confirmation button"));
    await expect(await canvas.findByText("Button label")).toBeInTheDocument();
    // Alignment + Width controls stay; their segmented switches are content-width
    // (not stretched — a visual check, not asserted here).
    await expect(canvas.getByText("Alignment")).toBeInTheDocument();
    await expect(canvas.getByText("Width")).toBeInTheDocument();
    await expect(canvas.getByText("Variant")).toBeInTheDocument();
    // Variant offers Solid + Outline only — Soft is removed for this block.
    await expect(canvas.getByLabelText("Solid")).toBeInTheDocument();
    await expect(canvas.getByLabelText("Outline")).toBeInTheDocument();
    await expect(canvas.queryByLabelText("Soft")).not.toBeInTheDocument();
    await expect(canvas.getByText("Accent color")).toBeInTheDocument();
    await expect(canvas.getByText("System URL")).toBeInTheDocument();
    // The default button has no per-button accent, so its effective colour is the
    // template accent (the story's v3 indigo, #5E6AD2) — the card preview and the
    // panel's selected swatch must agree (no hardcoded colour), matching the email
    // renderer's fallback.
    await expect(canvas.getByText("Confirm attendance")).toHaveStyle({
      backgroundColor: "#5E6AD2",
    });
    await expect(canvas.getByLabelText("#5E6AD2")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  },
};

export const SelectingABlockOpensSettings: Story = {
  args: {
    initialType: "briefing_page",
    initialContent: sampleBriefingDocument,
  },
  play: async ({ canvas }) => {
    if (window.innerWidth < 1024) return;
    // The styles panel ("Template styles") is the default; selecting the system
    // Event header block switches the right panel to its managed-block panel.
    await expect(canvas.getByText("Template styles")).toBeInTheDocument();
    await userEvent.click(canvas.getByText("Event header"));
    // The required-block inspector: REQUIRED eyebrow + the can't-be-removed note.
    await expect(await canvas.findByText("Required")).toBeInTheDocument();
    await expect(
      canvas.getByText(
        "Required for briefing pages. You can move it, but it cannot be removed.",
      ),
    ).toBeInTheDocument();
    await expect(canvas.getByText("Header style")).toBeInTheDocument();
    await expect(
      canvas.getByRole("button", { name: "Event header" }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(canvas.getByText("Background")).toBeInTheDocument();
    await expect(canvas.getByText("Text")).toBeInTheDocument();
    await expect(canvas.getByText("Show location")).toBeInTheDocument();
    await expect(canvas.getByText("Show date range")).toBeInTheDocument();
    await expect(canvas.queryByText("Banner image")).not.toBeInTheDocument();
  },
};

const BRIEFING_WITH_SECTION: TemplateDocument = {
  type: "doc",
  version: 1,
  content: [
    { type: "event_header", attrs: { showVenue: true } },
    {
      type: "attendee_details",
      attrs: { heading: "General information" },
    },
    {
      type: "section",
      attrs: { showTitle: true, title: "Travel & access" },
      content: [
        {
          type: "paragraph",
          content: [{ type: "text", text: "Shuttle every 20 min" }],
        },
      ],
    },
  ],
};

const HEADER_BANNER_FILE_ID = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const HEADER_BANNER_URL = `data:image/svg+xml,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1560 680">
  <rect width="1560" height="680" fill="#e7e4f5"/>
  <rect x="96" y="96" width="1368" height="488" rx="42" fill="#d9d4ef"/>
  <text x="160" y="356" text-anchor="start" font-family="Inter, sans-serif" font-size="76" font-weight="700" fill="#2f2947">Upclose 2026</text>
</svg>`)}`;

const BRIEFING_WITH_HEADER_BANNER: TemplateDocument = {
  type: "doc",
  version: 1,
  content: [
    {
      type: "event_header",
      attrs: {
        mode: "banner",
        bannerImage: {
          fileId: HEADER_BANNER_FILE_ID,
          alt: "Upclose 2026 banner",
        },
      },
    },
    {
      type: "attendee_details",
      attrs: { heading: "General information" },
    },
  ],
};

export const EventHeaderBannerSelected: Story = {
  args: {
    initialType: "briefing_page",
    initialContent: BRIEFING_WITH_HEADER_BANNER,
    resolveImageUrl: (fileId) =>
      fileId === HEADER_BANNER_FILE_ID ? HEADER_BANNER_URL : undefined,
  },
  play: async ({ canvas }) => {
    if (window.innerWidth < 1024) return;
    await userEvent.click(canvas.getByText("Event header"));
    await expect(
      canvas.getByRole("button", { name: "Banner" }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(canvas.getByText("Banner image")).toBeInTheDocument();
    await expect(canvas.getByText("Banner selected")).toBeInTheDocument();
    await expect(canvas.queryByText("Background")).not.toBeInTheDocument();
    const banner = canvas.getAllByAltText("Upclose 2026 banner")[0];
    if (!banner) throw new Error("Missing banner preview");
    await expect(banner).toBeVisible();
  },
};

const BRIEFING_WITH_SECTION_VARIABLE: TemplateDocument = {
  type: "doc",
  version: 1,
  content: [
    { type: "event_header", attrs: { showVenue: true } },
    {
      type: "attendee_details",
      attrs: { heading: "General information" },
    },
    {
      type: "section",
      attrs: { showTitle: true, title: "Travel & access" },
      content: [
        {
          type: "paragraph",
          content: [
            { type: "text", text: "Welcome, " },
            {
              type: "variable",
              attrs: { scope: "attendee", key: "firstName" },
            },
            { type: "text", text: "." },
          ],
        },
      ],
    },
  ],
};

const BRIEFING_WITH_LIST_VARIABLE: TemplateDocument = {
  type: "doc",
  version: 1,
  content: [
    { type: "event_header", attrs: { showVenue: true } },
    {
      type: "attendee_details",
      attrs: { heading: "General information" },
    },
    {
      type: "section",
      attrs: { showTitle: true, title: "What's next" },
      content: [
        {
          type: "paragraph",
          content: [
            {
              type: "text",
              text: "Keep this email handy, you'll need it, along with photo ID, at the accreditation desk.",
            },
          ],
        },
        {
          type: "bulletList",
          content: [
            {
              type: "listItem",
              content: [
                {
                  type: "paragraph",
                  content: [
                    { type: "text", text: "Arrive at " },
                    {
                      type: "variable",
                      attrs: { scope: "event", key: "location" },
                    },
                    { type: "text", text: " in good time." },
                  ],
                },
              ],
            },
            {
              type: "listItem",
              content: [
                {
                  type: "paragraph",
                  content: [
                    { type: "text", text: "Bring photo ID matching " },
                    {
                      type: "variable",
                      attrs: { scope: "attendee", key: "fullName" },
                    },
                    { type: "text", text: "." },
                  ],
                },
              ],
            },
          ],
        },
        {
          type: "image",
          attrs: {
            fileId: "00000000-0000-4000-8000-000000000000",
            filename: "image.png",
            widthMode: "normal",
            alignment: "center",
          },
        },
      ],
    },
  ],
};

const BRIEFING_WITH_SECTION_LINK: TemplateDocument = {
  type: "doc",
  version: 1,
  content: [
    { type: "event_header", attrs: { showVenue: true } },
    {
      type: "attendee_details",
      attrs: { heading: "General information" },
    },
    {
      type: "section",
      attrs: { showTitle: true, title: "Travel & access" },
      content: [
        {
          type: "paragraph",
          content: [
            { type: "text", text: "See the " },
            {
              type: "text",
              text: "travel guide",
              marks: [
                { type: "link", attrs: { href: "https://example.com/guide" } },
              ],
            },
            { type: "text", text: "." },
          ],
        },
      ],
    },
  ],
};

export const SectionSelected: Story = {
  args: { initialType: "briefing_page", initialContent: BRIEFING_WITH_SECTION },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByText("Travel & access"));
    await expect(
      await canvas.findByText("Editable section · owned by your team."),
    ).toBeInTheDocument();
    await expect(
      canvas.getByText("Show section title on page"),
    ).toBeInTheDocument();
    await expect(
      canvas.getByText("Who should see this section?"),
    ).toBeInTheDocument();
  },
};

export const GeneralInformationSelected: Story = {
  args: { initialType: "briefing_page", initialContent: BRIEFING_WITH_SECTION },
  play: async ({ canvas }) => {
    // The general-information card carries its author heading; selecting it
    // opens the managed panel with the editable heading + density controls.
    await userEvent.click(canvas.getByText("General information"));
    await expect(await canvas.findByText("You can change")).toBeInTheDocument();
    await expect(canvas.getByText("Heading")).toBeInTheDocument();
    await expect(canvas.getByText("Density")).toBeInTheDocument();
    await expect(canvas.getByText("Comfortable")).toBeInTheDocument();
    await expect(
      canvas.getByDisplayValue("General information"),
    ).toBeInTheDocument();
  },
};

export const AddSectionInsertsDirectly: Story = {
  args: { initialType: "briefing_page", initialContent: BRIEFING_WITH_SECTION },
  play: async ({ canvas }) => {
    // The sole "Add section" affordance lives at the bottom of the canvas (the
    // desktop action band is gone); it inserts a fresh section directly (no add
    // menu) and selects it. getByRole also asserts there's exactly one.
    await userEvent.click(canvas.getByRole("button", { name: "Add section" }));
    await expect(
      await canvas.findByText("Editable section · owned by your team."),
    ).toBeInTheDocument();
    await expect(canvas.getByDisplayValue("New section")).toBeInTheDocument();
    // No legacy add-menu choices appear.
    await expect(
      screen.queryByText("Rich text section"),
    ).not.toBeInTheDocument();
  },
};

const DESKTOP_CHROME = {
  title: "Arrival & access briefing",
  description:
    "What artists and crew need on arrival — gates, parking and contacts.",
} as const;

export const DesktopBriefing: Story = {
  args: {
    initialType: "briefing_page",
    initialContent: BRIEFING_WITH_SECTION,
    desktopChrome: DESKTOP_CHROME,
  },
  play: async ({ canvas }) => {
    // Full desktop chrome: header (with surface pill + docked actions), dotted
    // canvas, token cards, and the styles panel — with no group labels (v3).
    await expect(canvas.getByText("External page")).toBeInTheDocument();
    await expect(
      canvas.queryByText("System · required"),
    ).not.toBeInTheDocument();
  },
};

export const DesktopSectionSelected: Story = {
  args: {
    initialType: "briefing_page",
    initialContent: BRIEFING_WITH_SECTION,
    desktopChrome: DESKTOP_CHROME,
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByText("Travel & access"));
    // Selecting a section swaps the panel and shows the floating save pill.
    await expect(
      await canvas.findByText("Editable section · owned by your team."),
    ).toBeInTheDocument();
    await expect(canvas.getByText("2 unsaved changes")).toBeInTheDocument();
  },
};

export const DesktopRequiredSelected: Story = {
  args: {
    initialType: "briefing_page",
    initialContent: BRIEFING_WITH_SECTION,
    desktopChrome: DESKTOP_CHROME,
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByText("General information"));
    // The REQUIRED inspector keeps row editing inside the block, not sidebar.
    await expect(await canvas.findByText("Required")).toBeInTheDocument();
    await expect(canvas.queryByText("What it shows")).not.toBeInTheDocument();
    await expect(canvas.getByText("You can change")).toBeInTheDocument();
  },
};

export const DesktopAttendeeDetailsInlineEditing: Story = {
  args: {
    initialType: "briefing_page",
    initialContent: BRIEFING_WITH_SECTION,
    desktopChrome: DESKTOP_CHROME,
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByText("General information"));

    await expect(
      canvas.queryByText("Edit rows directly in the block."),
    ).not.toBeInTheDocument();
    await expect(
      canvas.queryByText("Choose which rows appear, their labels and order."),
    ).not.toBeInTheDocument();
    await expect(canvas.queryByText("What it shows")).not.toBeInTheDocument();
    expect(
      canvas.getAllByText("Hide rows without a value").length,
    ).toBeGreaterThan(0);
    await expect(
      canvas.getByRole("switch", { name: "Hide rows without a value" }),
    ).toBeInTheDocument();

    const rowLabels = await canvas.findAllByRole("textbox", {
      name: "Row label",
    });
    const firstLabel = rowLabels[0];
    if (!firstLabel) throw new Error("First row label missing");
    await expect(firstLabel).toHaveValue("Attendee");
    const firstSource = canvas.getAllByRole("combobox", {
      name: "Row value",
    })[0];
    if (!firstSource) throw new Error("First source dropdown missing");
    await expect(firstSource).toBeVisible();

    await userEvent.click(firstSource);
    await expect(await screen.findByText("Attendee")).toBeVisible();
    await expect(await screen.findByText("Guestlist")).toBeVisible();
    expect(
      (await screen.findAllByText("Assigned items")).length,
    ).toBeGreaterThan(1);
    await expect(await screen.findByText("Assigned item count")).toBeVisible();
    await expect(await screen.findByText("Custom fields")).toBeVisible();
    await expect(await screen.findByText("Meal preference")).toBeVisible();
    await userEvent.click(screen.getByText("Meal preference"));

    await userEvent.click(canvas.getByRole("button", { name: "Add row" }));
    await expect(
      (await canvas.findAllByRole("textbox", { name: "Row label" })).at(-1),
    ).toHaveValue("New row");

    const removeButton = canvas
      .getAllByRole("button", { name: /^Remove row/ })
      .at(-1);
    if (!removeButton) throw new Error("Remove row button missing");
    await userEvent.click(removeButton);
    await waitFor(() =>
      expect(
        canvas.getAllByRole("textbox", { name: "Row label" }),
      ).toHaveLength(rowLabels.length),
    );

    const handle = canvas.getByRole("button", { name: "Reorder Attendee row" });
    handle.focus();
    await userEvent.keyboard("[Space][ArrowDown][Space]");
    await waitFor(() => {
      const reordered = canvas.getAllByRole("textbox", {
        name: "Row label",
      })[0];
      if (!reordered) throw new Error("Reordered row label missing");
      expect(reordered).toHaveValue("Partner");
    });
  },
};

const BRIEFING_VISIBLE_SECTION: TemplateDocument = {
  type: "doc",
  version: 1,
  content: [
    { type: "event_header", attrs: { showVenue: true } },
    {
      type: "attendee_details",
      attrs: { heading: "General information" },
    },
    {
      type: "section",
      attrs: {
        showTitle: true,
        title: "Travel & access",
        visibility: {
          version: 1,
          mode: "show",
          logic: "any",
          conditions: [
            {
              source: "guestlist",
              field: "id",
              operator: "equals",
              value: {
                kind: "id",
                id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
              },
            },
          ],
        },
      },
      content: [
        {
          type: "paragraph",
          content: [{ type: "text", text: "Shuttle every 20 min" }],
        },
      ],
    },
  ],
};

export const DesktopSectionVisibility: Story = {
  args: {
    initialType: "briefing_page",
    initialContent: BRIEFING_VISIBLE_SECTION,
    desktopChrome: DESKTOP_CHROME,
  },
  play: async ({ canvas }) => {
    // The card carries the audience chip; selecting it resolves the sentence.
    await expect(canvas.getByText("Artists only")).toBeInTheDocument();
    await userEvent.click(canvas.getByText("Travel & access"));
    await expect(
      await canvas.findByText("Shown only to Artists."),
    ).toBeInTheDocument();
  },
};

/** A saved custom theme (green accent, cream surfaces) — verifies the colour
 *  tokens flow into the cards, matching the v3 custom-theme design. */
const CUSTOM_STYLE: TemplateStyleConfiguration = {
  ...DEFAULT_TEMPLATE_STYLE,
  pageBackground: "#F1ECDF",
  contentBackground: "#FFFFFF",
  accentColor: "#2E7A57",
  textColor: "#1C1C1D",
  borderColor: "#E7DECB",
  cardRadius: 13,
};

export const DesktopCustomTheme: Story = {
  args: {
    initialType: "briefing_page",
    initialContent: BRIEFING_WITH_SECTION,
    initialStyle: CUSTOM_STYLE,
    desktopChrome: DESKTOP_CHROME,
  },
  play: async ({ canvas }) => {
    // The styles panel reflects the saved custom accent (unique hex) — the
    // sliders + pills pick it up. ("Template styles" appears twice: the toggle
    // and the panel title, so assert on the hex instead.)
    await expect(canvas.getByText("#2E7A57")).toBeInTheDocument();
  },
};

export const DesktopAttendeeEmail: Story = {
  args: {
    initialType: "attendee_email",
    initialSubject: "You're confirmed for {{ event.name }}",
    desktopChrome: {
      title: "Accreditation confirmed",
      description: "Sent automatically when an attendee is approved.",
    },
  },
  play: async ({ canvas }) => {
    // Email chrome + subject row + the email-specific Trigger metadata row.
    await expect(canvas.getByText("Subject")).toBeInTheDocument();
    await expect(canvas.getByText("Trigger")).toBeInTheDocument();
    await expect(canvas.getByText("On approval")).toBeInTheDocument();
  },
};

export const ReadOnly: Story = {
  args: {
    initialType: "briefing_page",
    initialContent: sampleBriefingDocument,
    readOnly: true,
  },
};

export const OrderPageDeferred: Story = {
  args: { initialType: "order_page" },
  play: async ({ canvas }) => {
    // Partner-worksheet pages show a friendly deferred state, not a canvas.
    await expect(canvas.getByText("Partner worksheet")).toBeInTheDocument();
    await expect(canvas.getByText("Coming with Orders")).toBeInTheDocument();
    await expect(
      canvas.getByText("Editing will be available with Orders."),
    ).toBeInTheDocument();
    await expect(
      canvas.queryByRole("button", { name: "Add section" }),
    ).not.toBeInTheDocument();
    // No payment/checkout wording in the visible surface.
    await expect(
      canvas.queryByText(/payment|checkout|invoice|cart/i),
    ).not.toBeInTheDocument();
  },
};

export const OrderEmailDeferred: Story = {
  args: { initialType: "order_email" },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText("Partner worksheet email"),
    ).toBeInTheDocument();
    await expect(
      canvas.getByText(/workflow email for the partner worksheet/i),
    ).toBeInTheDocument();
    await expect(canvas.getByText("Coming with Orders")).toBeInTheDocument();
    await expect(
      canvas.queryByText(/payment|checkout|invoice|cart/i),
    ).not.toBeInTheDocument();
  },
};

const MOBILE = { viewport: { defaultViewport: "mobileLg" } } as const;

export const MobileBriefing: Story = {
  parameters: MOBILE,
  args: {
    initialType: "briefing_page",
    initialContent: BRIEFING_WITH_SECTION,
    chrome: { title: "Arrival & access briefing", unsavedCount: 2 },
  },
  play: async ({ canvas }) => {
    // Mobile chrome (header / action bar / save bar) and the grouped cards, with
    // no right properties panel.
    await expect(canvas.getByText("Arrival & access briefing")).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Edit" })).toBeVisible();
    await expect(canvas.getByText("Event header")).toBeVisible();
    await expect(canvas.getByText("2 unsaved changes")).toBeVisible();
    await expect(canvas.queryByText("Template styles")).not.toBeInTheDocument();
  },
};

export const MobileSectionActions: Story = {
  parameters: MOBILE,
  args: { initialType: "briefing_page", initialContent: BRIEFING_WITH_SECTION },
  play: async ({ canvas }) => {
    // The section "…" opens the actions bottom sheet (portaled).
    const more = canvas.getAllByRole("button", { name: "More actions" });
    const last = more.at(-1);
    if (last) await userEvent.click(last);
    await expect(await screen.findByText("Edit section")).toBeVisible();
    await expect(screen.getByText("Move up")).toBeVisible();
    await expect(screen.getByText("Duplicate section")).toBeVisible();
    await expect(screen.getByText("Delete section")).toBeVisible();
  },
};

export const MobileAddSection: Story = {
  parameters: MOBILE,
  args: { initialType: "briefing_page", initialContent: BRIEFING_WITH_SECTION },
  play: async ({ canvas }) => {
    // Mobile `+ Add section` inserts directly too — a new card, no add sheet.
    await userEvent.click(canvas.getByRole("button", { name: "Add section" }));
    await expect(await canvas.findByText("New section")).toBeVisible();
    await expect(
      screen.queryByText("Rich text section"),
    ).not.toBeInTheDocument();
  },
};

export const MobileVisibility: Story = {
  parameters: MOBILE,
  args: { initialType: "briefing_page", initialContent: BRIEFING_WITH_SECTION },
  play: async ({ canvas }) => {
    const more = canvas.getAllByRole("button", { name: "More actions" });
    const last = more.at(-1);
    if (last) await userEvent.click(last);
    await userEvent.click(await screen.findByText("Visibility"));
    await expect(
      await screen.findByText("Who should see this section?"),
    ).toBeVisible();
    // The audience options render inline (no nested dropdown): Everyone + the
    // guestlists, plus a dedicated custom-visibility entry.
    await expect(screen.getByText("Everyone")).toBeVisible();
    await expect(screen.getByText("Edit custom visibility")).toBeVisible();
  },
};

export const MobileManagedDetails: Story = {
  parameters: MOBILE,
  args: { initialType: "briefing_page", initialContent: BRIEFING_WITH_SECTION },
  play: async ({ canvas }) => {
    // Cards: event header, general information, Travel & access.
    const more = canvas.getAllByRole("button", { name: "More actions" });
    if (more[1]) await userEvent.click(more[1]);
    await expect(await screen.findByText("You can change")).toBeVisible();
    await expect(screen.getByText("Density")).toBeVisible();
  },
};

export const MobileEmail: Story = {
  parameters: MOBILE,
  args: {
    initialType: "attendee_email",
    initialSubject: "You're confirmed for {{ event.name }}",
    chrome: { title: "Accreditation confirmed", unsavedCount: 1 },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Subject")).toBeVisible();
    await expect(canvas.getByText("Confirmation button")).toBeVisible();
    await expect(canvas.getByText("1 unsaved change")).toBeVisible();
    await expect(canvas.queryByText("Template styles")).not.toBeInTheDocument();
  },
};

export const MobileButtonSettings: Story = {
  parameters: MOBILE,
  args: { initialType: "attendee_email" },
  play: async ({ canvas }) => {
    // Email body order: intro section, confirmation button, footer section.
    const more = canvas.getAllByRole("button", { name: "More actions" });
    if (more[1]) await userEvent.click(more[1]);
    await expect(await screen.findByText("Button label")).toBeVisible();
    // The mobile sheet hides the variant chooser (v3) but keeps accent + a
    // combined locked action row.
    await expect(screen.getByText("Accent color")).toBeVisible();
    await expect(screen.queryByText("Variant")).not.toBeInTheDocument();
  },
};

export const MobileOrderDeferred: Story = {
  parameters: MOBILE,
  args: { initialType: "order_page" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Partner worksheet")).toBeVisible();
    await expect(canvas.getByText("Coming with Orders")).toBeVisible();
  },
};

export const MobileTextEditing: Story = {
  parameters: MOBILE,
  args: { initialType: "briefing_page", initialContent: BRIEFING_WITH_SECTION },
  play: async ({ canvas }) => {
    // Tapping a section activates editing → the contextual toolbar appears,
    // only while editing (no global toolbar).
    await userEvent.click(canvas.getByText("Travel & access"));
    // The contextual toolbar fades in; wait for it to settle before asserting
    // visibility so we never sample it mid-animation.
    const bold = await canvas.findByLabelText("Bold");
    await waitFor(() => expect(bold).toBeVisible());
    await expect(canvas.getByLabelText("Italic")).toBeVisible();
    await expect(canvas.getByLabelText("Link")).toBeVisible();
  },
};

const IMAGE_FILE_ID = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";

const BRIEFING_WITH_IMAGE: TemplateDocument = {
  type: "doc",
  version: 1,
  content: [
    { type: "event_header", attrs: { showVenue: true } },
    {
      type: "attendee_details",
      attrs: { heading: "General information" },
    },
    {
      type: "section",
      attrs: { showTitle: true, title: "Travel & access" },
      content: [
        {
          type: "paragraph",
          content: [{ type: "text", text: "Approach via the South Gate." }],
        },
        {
          type: "image",
          attrs: { fileId: IMAGE_FILE_ID, filename: "south-gate-map.jpg" },
        },
        {
          type: "paragraph",
          content: [
            { type: "text", text: "Stewards may ask to see this page." },
          ],
        },
      ],
    },
  ],
};

const BRIEFING_WITH_CALLOUT: TemplateDocument = {
  type: "doc",
  version: 1,
  content: [
    { type: "event_header", attrs: { showVenue: true } },
    {
      type: "attendee_details",
      attrs: { heading: "General information" },
    },
    {
      type: "section",
      attrs: { showTitle: true, title: "Travel & access" },
      content: [
        {
          type: "paragraph",
          content: [{ type: "text", text: "Approach via the South Gate." }],
        },
        {
          type: "callout",
          attrs: { tone: "warning" },
          content: [
            {
              type: "heading",
              attrs: { level: 3 },
              content: [{ type: "text", text: "Gate closes at 18:00" }],
            },
            {
              type: "paragraph",
              content: [
                { type: "text", text: "Arrive early to clear security." },
              ],
            },
          ],
        },
        {
          type: "paragraph",
          content: [
            { type: "text", text: "Stewards may ask to see this page." },
          ],
        },
      ],
    },
  ],
};

export const DesktopSectionCallout: Story = {
  args: {
    initialType: "briefing_page",
    initialContent: BRIEFING_WITH_CALLOUT,
    desktopChrome: DESKTOP_CHROME,
  },
  play: async ({ canvas }) => {
    // Activating the section mounts the editor; the callout renders with its
    // icon, editable title + body, and the drag handle wires up without error.
    await userEvent.click(canvas.getByText("Travel & access"));
    await expect(
      await canvas.findByText("Gate closes at 18:00"),
    ).toBeInTheDocument();
    await expect(
      canvas.getByText("Arrive early to clear security."),
    ).toBeInTheDocument();
  },
};

export const DesktopSectionImage: Story = {
  args: {
    initialType: "briefing_page",
    initialContent: BRIEFING_WITH_IMAGE,
    desktopChrome: DESKTOP_CHROME,
  },
  play: async ({ canvas }) => {
    // Selecting the section activates editing; selecting the embedded image opens
    // its floating toolbar (alignment / size / replace / remove). The toolbar
    // renders in a portal, so assert its controls on the document body.
    await userEvent.click(canvas.getByText("Travel & access"));
    const chip = await canvas.findByText("south-gate-map.jpg");
    await expect(chip).toBeInTheDocument();
    await userEvent.click(chip);
    await expect(
      await screen.findByRole("button", { name: "Remove image" }),
    ).toBeInTheDocument();
    await expect(
      screen.getByRole("button", { name: "Align center" }),
    ).toBeInTheDocument();
    await expect(
      screen.getByRole("button", { name: "Full width" }),
    ).toBeInTheDocument();
  },
};

export const MobileSectionImage: Story = {
  parameters: MOBILE,
  args: { initialType: "briefing_page", initialContent: BRIEFING_WITH_IMAGE },
  play: async ({ canvas }) => {
    // Mobile: tapping the section docks the toolbar; tapping the image opens its
    // floating controls (portaled) while the filename chip stays in place.
    await userEvent.click(canvas.getByText("Travel & access"));
    const chip = await canvas.findByText("south-gate-map.jpg");
    await expect(chip).toBeVisible();
    await userEvent.click(chip);
    await expect(
      await screen.findByRole("button", { name: "Remove image" }),
    ).toBeInTheDocument();
  },
};

export const DesktopVariableEditing: Story = {
  args: {
    initialType: "briefing_page",
    initialContent: BRIEFING_WITH_SECTION_VARIABLE,
    desktopChrome: DESKTOP_CHROME,
  },
  play: async ({ canvas }) => {
    // Activate the section, click the variable pill to open the in-place catalog
    // popover (portaled), and swap the variable — the pill updates to the new one.
    await userEvent.click(canvas.getByText("Travel & access"));
    const pill = await canvas.findByRole("button", { name: "First name" });
    await userEvent.click(pill);
    await userEvent.click(
      await screen.findByRole("button", { name: "Full name" }),
    );
    await expect(
      await canvas.findByRole("button", { name: "Full name" }),
    ).toBeInTheDocument();
  },
};

export const DesktopInactiveVariableEditing: Story = {
  args: {
    initialType: "briefing_page",
    initialContent: BRIEFING_WITH_SECTION_VARIABLE,
    desktopChrome: DESKTOP_CHROME,
  },
  play: async ({ canvas }) => {
    // Single-click edit: the variable pill in an UNSELECTED section is clickable
    // straight away — it opens the catalog popover and swaps in place, without
    // first selecting the section.
    await userEvent.click(
      await canvas.findByRole("button", { name: "First name" }),
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "Full name" }),
    );
    await expect(
      await canvas.findByRole("button", { name: "Full name" }),
    ).toBeInTheDocument();
  },
};

export const DesktopListVariableEditing: Story = {
  args: {
    initialType: "briefing_page",
    initialContent: BRIEFING_WITH_LIST_VARIABLE,
    desktopChrome: DESKTOP_CHROME,
  },
  play: async ({ canvas }) => {
    // Activate the section, then click a variable pill INSIDE A LIST — it should
    // open the in-place catalog popover and swap, exactly like a paragraph variable.
    await userEvent.click(canvas.getByText("What's next"));
    await userEvent.click(
      await canvas.findByRole("button", { name: "Full name" }),
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "First name" }),
    );
    await expect(
      await canvas.findByRole("button", { name: "First name" }),
    ).toBeInTheDocument();
  },
};

export const DesktopLinkEditing: Story = {
  args: {
    initialType: "briefing_page",
    initialContent: BRIEFING_WITH_SECTION_LINK,
    desktopChrome: DESKTOP_CHROME,
  },
  play: async ({ canvas }) => {
    // Activate the section, then click the rendered link — the in-place link
    // editor (portaled) opens pre-filled with the current URL, with a Remove
    // control. Confirms clicking an existing link is editable, not just the
    // toolbar create flow.
    await userEvent.click(canvas.getByText("Travel & access"));
    await userEvent.click(await canvas.findByText("travel guide"));
    await expect(
      await screen.findByDisplayValue("https://example.com/guide"),
    ).toBeVisible();
    await expect(
      screen.getByRole("button", { name: "Remove" }),
    ).toBeInTheDocument();
  },
};

const BRIEFING_CUSTOM_VISIBILITY: TemplateDocument = {
  type: "doc",
  version: 1,
  content: [
    { type: "event_header", attrs: { showVenue: true } },
    {
      type: "section",
      attrs: {
        showTitle: true,
        title: "Crew notes",
        visibility: {
          version: 1,
          mode: "hide",
          logic: "all",
          conditions: [
            {
              source: "guestlist",
              field: "id",
              operator: "equals",
              value: {
                kind: "id",
                id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
              },
            },
          ],
        },
      },
      content: [
        { type: "paragraph", content: [{ type: "text", text: "Crew only." }] },
      ],
    },
  ],
};

export const DesktopSectionCustomVisibility: Story = {
  args: {
    initialType: "briefing_page",
    initialContent: BRIEFING_CUSTOM_VISIBILITY,
    desktopChrome: DESKTOP_CHROME,
  },
  play: async ({ canvas }) => {
    // A custom rule shows a readable summary of the rule in the panel (the
    // resolved field/operator/value), not just the generic "A custom rule…" hint.
    await userEvent.click(canvas.getByText("Crew notes"));
    await expect(await canvas.findByText(/Artists/)).toBeInTheDocument();
  },
};
