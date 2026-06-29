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
    // Layout sliders are present with semantic labels (not pixel values).
    await expect(canvas.getByText("Corners")).toBeInTheDocument();
    await expect(canvas.getByText("Padding")).toBeInTheDocument();
    await expect(canvas.getByText("Spacing")).toBeInTheDocument();
    await expect(
      canvas.getByRole("slider", { name: "Corners" }),
    ).toBeInTheDocument();
    await expect(
      canvas.getByRole("slider", { name: "Padding" }),
    ).toBeInTheDocument();
    await expect(
      canvas.getByRole("slider", { name: "Spacing" }),
    ).toBeInTheDocument();
    // The default values read as semantic steps.
    await expect(canvas.getByText("Rounded")).toBeInTheDocument();
    await expect(canvas.getByText("Comfortable")).toBeInTheDocument();
    await expect(canvas.getByText("Normal")).toBeInTheDocument();
    // The Template metadata block is present.
    await expect(canvas.getByText("Referenced by")).toBeInTheDocument();
    await expect(canvas.getByText("Last saved")).toBeInTheDocument();
    // Disallowed controls stay removed.
    expect(canvas.queryByText("Content background")).toBeNull();
    expect(canvas.queryByText("Content width")).toBeNull();
  },
};

/** Moving each slider updates the semantic label on the right — no pixels. */
export const LayoutSlidersInteractive: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // Corners: default Rounded -> ArrowLeft -> Soft.
    const corners = canvas.getByRole("slider", { name: "Corners" });
    corners.focus();
    await userEvent.keyboard("[ArrowLeft]");
    await expect(canvas.getByText("Soft")).toBeInTheDocument();
    // Padding: default Comfortable -> ArrowRight -> Roomy.
    const padding = canvas.getByRole("slider", { name: "Padding" });
    padding.focus();
    await userEvent.keyboard("[ArrowRight]");
    await expect(canvas.getByText("Roomy")).toBeInTheDocument();
    // Spacing: default Normal -> ArrowRight -> Relaxed.
    const spacing = canvas.getByRole("slider", { name: "Spacing" });
    spacing.focus();
    await userEvent.keyboard("[ArrowRight]");
    await expect(canvas.getByText("Relaxed")).toBeInTheDocument();
    // Still no pixel value after interacting.
    expect(canvasElement.textContent ?? "").not.toMatch(/\d\s*px/i);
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
    // Read-only panel: both layout sliders are disabled.
    expect(canvas.getByRole("slider", { name: "Corners" })).toBeDisabled();
    expect(canvas.getByRole("slider", { name: "Padding" })).toBeDisabled();
    expect(canvas.getByRole("slider", { name: "Spacing" })).toBeDisabled();
  },
};
