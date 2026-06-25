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
};

const StatefulForm = ({
  typeLocked,
  disabled,
  initialType,
  initialStyle,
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
  },
  parameters: { layout: "centered" },
} satisfies Meta<typeof StatefulForm>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // Colors are editable: pick an accent preset and confirm the field's hex.
    await expect(canvas.getByText("Accent color")).toBeInTheDocument();
    await userEvent.click(canvas.getByLabelText("#4F5BC4"));
    await expect(canvas.getByText("#4F5BC4")).toBeInTheDocument();
    // The "+" custom swatch opens the draggable spectrum picker (hex field).
    await userEvent.click(canvas.getByLabelText("Accent color — custom"));
    const page = within(document.body);
    await expect(
      await page.findByLabelText("Accent color hex value"),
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
    // No raw pixel value is shown anywhere in the panel.
    expect(canvasElement.textContent ?? "").not.toMatch(/\d\s*px/i);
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
