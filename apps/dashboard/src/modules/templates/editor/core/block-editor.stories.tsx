import { useTranslation } from "@runsheet/i18n";
import {
  createDefaultDocument,
  DEFAULT_TEMPLATE_STYLE,
  type TemplateDocument,
  type TemplateStyleConfiguration,
  type TemplateType,
} from "@runsheet/validation";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, screen, userEvent, waitFor } from "storybook/test";
import { MOCK_CONDITION_DATA } from "@/modules/templates/editor/__fixtures__/condition-catalog-data";
import { sampleBriefingDocument } from "@/modules/templates/editor/__fixtures__/template-documents";
import { MobileEditorHeader } from "@/modules/templates/editor/components/mobile/mobile-editor-header";
import { MobileSaveBar } from "@/modules/templates/editor/components/mobile/mobile-save-bar";
import { BlockEditor } from "@/modules/templates/editor/core/block-editor";
import { buildConditionCatalog } from "@/modules/templates/editor/registries/template-condition-catalog";
import { buildVariableScopeGroups } from "@/modules/templates/editor/registries/template-variable-catalog";

const StatefulBlockEditor = ({
  initialType,
  readOnly = false,
  initialContent,
  initialSubject,
  chrome,
}: {
  initialType: TemplateType;
  readOnly?: boolean;
  initialContent?: TemplateDocument;
  initialSubject?: string;
  /** When set, renders the demo mobile chrome (header / action bar / save bar). */
  chrome?: { title: string; unsavedCount: number };
}) => {
  const t = useTranslation();
  const [style, setStyle] = useState<TemplateStyleConfiguration>(
    DEFAULT_TEMPLATE_STYLE,
  );
  const [subject, setSubject] = useState(initialSubject ?? "");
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
        styleConfiguration={style}
        readOnly={readOnly}
        uploadHandler={async () => undefined}
        placeholder={t("templates.editor.canvas.placeholder")}
        typeValue={initialType}
        typeLocked
        onTypeChange={() => undefined}
        onDocChange={() => undefined}
        onStyleChange={setStyle}
        subject={subject}
        onSubjectChange={setSubject}
        mobileActionBar={chrome ? {} : undefined}
        header={
          chrome ? (
            <MobileEditorHeader
              title={chrome.title}
              typeLabel={t(`templates.types.${initialType}`)}
              unsaved={chrome.unsavedCount > 0}
            />
          ) : undefined
        }
        footer={
          chrome ? (
            <MobileSaveBar
              state={chrome.unsavedCount > 0 ? "dirty" : "idle"}
              canSave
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
    // Flat fixture normalizes to the section model: system group + sections.
    await expect(canvas.getByText("System · required")).toBeInTheDocument();
    await expect(canvas.getByText("Sections · editable")).toBeInTheDocument();
    await expect(canvas.getByText("Event header")).toBeInTheDocument();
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
    await expect(canvas.getByText("Subject line")).toBeInTheDocument();
    await expect(canvas.getByText("Required")).toBeInTheDocument();
    await expect(canvas.getByText("Event name")).toBeInTheDocument();
    await expect(canvas.getByText("Email body")).toBeInTheDocument();
    // The default attendee email seeds the required confirmation button.
    await expect(canvas.getByText("Confirmation button")).toBeInTheDocument();
    // Email surfaces have a single ordered body — no separate system group.
    await expect(
      canvas.queryByText("System · required"),
    ).not.toBeInTheDocument();
  },
};

export const EmailSubjectRequired: Story = {
  args: { initialType: "attendee_email", initialSubject: "" },
  play: async ({ canvas }) => {
    // A blank subject is the invalid/required state (save validation lives in
    // the form; the card surfaces the requirement).
    await expect(canvas.getByText("Subject line")).toBeInTheDocument();
    await expect(
      canvas.getByText("A subject is required for attendee emails."),
    ).toBeInTheDocument();
  },
};

export const EmailSubjectEditing: Story = {
  args: { initialType: "attendee_email", initialSubject: "" },
  play: async ({ canvas }) => {
    const input = canvas.getByLabelText("Subject line");
    await userEvent.type(input, "Welcome aboard");
    await expect(input).toHaveValue("Welcome aboard");
    // Typing a subject clears the required state.
    await expect(
      canvas.queryByText("A subject is required for attendee emails."),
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
    await expect(canvas.getByText("Alignment")).toBeInTheDocument();
    await expect(canvas.getByText("Variant")).toBeInTheDocument();
    await expect(canvas.getByText("Accent color")).toBeInTheDocument();
    await expect(canvas.getByText("System URL")).toBeInTheDocument();
    await expect(
      canvas.getByText(
        "The confirmation button is required for attendee emails, so it can't be removed.",
      ),
    ).toBeInTheDocument();
  },
};

export const SelectingABlockOpensSettings: Story = {
  args: {
    initialType: "briefing_page",
    initialContent: sampleBriefingDocument,
  },
  play: async ({ canvas }) => {
    // The styles panel ("Template styles") is the default; selecting the system
    // Event header block switches the right panel to its managed-block panel.
    await expect(canvas.getByText("Template styles")).toBeInTheDocument();
    await userEvent.click(canvas.getByText("Event header"));
    // The managed-block panel shows the required-block note (panel-only).
    await expect(
      await canvas.findByText(
        "This block is required, so it can't be deleted.",
      ),
    ).toBeInTheDocument();
  },
};

const BRIEFING_WITH_SECTION: TemplateDocument = {
  type: "doc",
  version: 1,
  content: [
    { type: "event_header", attrs: { showVenue: true } },
    {
      type: "attendee_details",
      attrs: { showCustomFields: true, heading: "General information" },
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
    // `+ Add section` inserts a fresh section directly (no add menu) and selects
    // it — the section panel opens with the new title.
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
    await expect(canvas.getByText("System · required")).toBeVisible();
    await expect(canvas.getByText("Sections · editable")).toBeVisible();
    await expect(canvas.getByText("Unsaved changes")).toBeVisible();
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
    await expect(screen.getByText("Shown to")).toBeVisible();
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
    await expect(canvas.getByText("Subject line")).toBeVisible();
    await expect(canvas.getByText("Email body")).toBeVisible();
    await expect(canvas.getByText("Confirmation button")).toBeVisible();
    await expect(canvas.getByText("Unsaved changes")).toBeVisible();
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
    await expect(screen.getByText("Variant")).toBeVisible();
    await expect(screen.getByText("Move up")).toBeVisible();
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
