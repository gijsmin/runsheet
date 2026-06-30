import {
  DEFAULT_TEMPLATE_STYLE,
  type TemplateStyleConfiguration,
  type TemplateType,
} from "@runsheet/validation";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";
import { TemplateStylesForm } from "@/modules/templates/editor/components/template-styles-form";

type StoryArgs = {
  typeLocked: boolean;
  disabled: boolean;
  initialType: TemplateType;
  initialStyle: TemplateStyleConfiguration;
  referencedCount: number;
  lastSavedAt: string | null;
};

const StatefulForm = ({
  typeLocked,
  disabled,
  initialType,
  initialStyle,
  referencedCount,
  lastSavedAt,
}: StoryArgs) => {
  const [value, setValue] = useState<TemplateStyleConfiguration>(initialStyle);
  const [type, setType] = useState<TemplateType>(initialType);
  return (
    <div className="w-80 overflow-hidden rounded-xl border border-border-2 bg-surface">
      <TemplateStylesForm
        value={value}
        onChange={setValue}
        typeValue={type}
        onTypeChange={setType}
        typeLocked={typeLocked}
        disabled={disabled}
        referencedCount={referencedCount}
        lastSavedAt={lastSavedAt}
      />
    </div>
  );
};

const meta = {
  title: "Dashboard/Templates/TemplateStylesForm",
  component: StatefulForm,
  args: {
    typeLocked: false,
    disabled: false,
    initialType: "briefing_page",
    initialStyle: DEFAULT_TEMPLATE_STYLE,
    referencedCount: 2,
    lastSavedAt: "2026-06-29T12:00:00.000Z",
  },
  parameters: { layout: "centered" },
} satisfies Meta<typeof StatefulForm>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = within(document.body);
    // Colours are compact rows: open the Accent swatch and pick a preset.
    await expect(canvas.getByText("Accent")).toBeInTheDocument();
    await userEvent.click(canvas.getByLabelText("Accent"));
    await userEvent.click(await page.findByLabelText("#4F5BC4"));
    await expect(canvas.getByText("#4F5BC4")).toBeInTheDocument();
    // The swatch popover also exposes the draggable spectrum (hex field).
    await expect(
      await page.findByLabelText("Accent hex value"),
    ).toBeInTheDocument();
    // Layout controls with px readouts.
    await expect(canvas.getByText("Card radius")).toBeInTheDocument();
    await expect(canvas.getByText("Section padding")).toBeInTheDocument();
    await expect(canvas.getByText("Card spacing")).toBeInTheDocument();
    await expect(
      canvas.getByRole("slider", { name: "Card radius" }),
    ).toBeInTheDocument();
    await expect(
      canvas.getByRole("slider", { name: "Section padding" }),
    ).toBeInTheDocument();
    await expect(
      canvas.getByRole("slider", { name: "Card spacing" }),
    ).toBeInTheDocument();
    // The default values read in pixels (radius + spacing both 12 px).
    await expect(canvas.getAllByText("12 px").length).toBeGreaterThanOrEqual(1);
    await expect(canvas.getByText("24 px")).toBeInTheDocument();
    // Content background is now editable; muted text is not shown.
    await expect(canvas.getByText("Content background")).toBeInTheDocument();
    expect(canvas.queryByText("Muted text")).toBeNull();
    expect(canvas.queryByText("Content width")).toBeNull();
    // The Template metadata block is present.
    await expect(canvas.getByText("Referenced by")).toBeInTheDocument();
    await expect(canvas.getByText("Last saved")).toBeInTheDocument();
  },
};

/** Moving each slider updates the px readout on the right. */
export const LayoutSlidersInteractive: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // Card radius: 12 px -> ArrowRight (+1px) -> 13 px.
    const radius = canvas.getByRole("slider", { name: "Card radius" });
    radius.focus();
    await userEvent.keyboard("[ArrowRight]");
    await expect(canvas.getByText("13 px")).toBeInTheDocument();
    // Section padding: 24 px -> ArrowRight -> 32 px.
    const padding = canvas.getByRole("slider", { name: "Section padding" });
    padding.focus();
    await userEvent.keyboard("[ArrowRight]");
    await expect(canvas.getByText("32 px")).toBeInTheDocument();
    // Card spacing: 12 px -> ArrowRight -> 16 px.
    const spacing = canvas.getByRole("slider", { name: "Card spacing" });
    spacing.focus();
    await userEvent.keyboard("[ArrowRight]");
    await expect(canvas.getByText("16 px")).toBeInTheDocument();
  },
};

export const CornersSquare: Story = {
  args: { initialStyle: { ...DEFAULT_TEMPLATE_STYLE, cardRadius: 0 } },
};

export const CornersPill: Story = {
  args: { initialStyle: { ...DEFAULT_TEMPLATE_STYLE, cardRadius: 24 } },
};

export const PaddingCompact: Story = {
  args: {
    initialStyle: { ...DEFAULT_TEMPLATE_STYLE, paddingDensity: "compact" },
  },
};

export const PaddingRoomy: Story = {
  args: {
    initialStyle: { ...DEFAULT_TEMPLATE_STYLE, paddingDensity: "spacious" },
  },
};

export const SpacingRelaxed: Story = {
  args: {
    initialStyle: { ...DEFAULT_TEMPLATE_STYLE, contentSpacing: "relaxed" },
  },
};

export const SpacingAiry: Story = {
  args: {
    initialStyle: { ...DEFAULT_TEMPLATE_STYLE, contentSpacing: "airy" },
  },
};

export const TypeLocked: Story = {
  args: { typeLocked: true },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // Read-only panel: the layout sliders are disabled.
    expect(canvas.getByRole("slider", { name: "Card radius" })).toBeDisabled();
    expect(
      canvas.getByRole("slider", { name: "Section padding" }),
    ).toBeDisabled();
    expect(canvas.getByRole("slider", { name: "Card spacing" })).toBeDisabled();
  },
};
