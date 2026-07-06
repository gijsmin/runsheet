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
    // Layout controls are segmented choices; the old padding knob stays gone.
    await expect(canvas.getByText("Card radius")).toBeInTheDocument();
    await expect(canvas.getByText("Block spacing")).toBeInTheDocument();
    expect(canvas.queryByText("Section padding")).toBeNull();
    await expect(
      canvas.getByRole("group", { name: "Card radius" }),
    ).toBeInTheDocument();
    await expect(canvas.getByRole("button", { name: "Round" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(
      canvas.getByRole("button", { name: "Regular" }),
    ).toHaveAttribute("aria-pressed", "true");
    // Content background is now editable; muted text is not shown.
    await expect(canvas.getByText("Content background")).toBeInTheDocument();
    expect(canvas.queryByText("Muted text")).toBeNull();
    expect(canvas.queryByText("Content width")).toBeNull();
    // The Template metadata block is present.
    await expect(canvas.getByText("Referenced by")).toBeInTheDocument();
    await expect(canvas.getByText("Last saved")).toBeInTheDocument();
  },
};

/** Selecting a segment updates the active radius option. */
export const CardRadiusSegmentedControl: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Pill" }));
    await expect(canvas.getByRole("button", { name: "Pill" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  },
};

export const BlockSpacingSegmentedControl: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Spacious" }));
    await expect(
      canvas.getByRole("button", { name: "Spacious" }),
    ).toHaveAttribute("aria-pressed", "true");
  },
};

export const CornersSquare: Story = {
  args: { initialStyle: { ...DEFAULT_TEMPLATE_STYLE, cardRadius: 0 } },
};

export const CornersPill: Story = {
  args: { initialStyle: { ...DEFAULT_TEMPLATE_STYLE, cardRadius: 24 } },
};

export const TypeLocked: Story = {
  args: { typeLocked: true },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // Read-only panel: all radius options are disabled.
    expect(canvas.getByRole("button", { name: "None" })).toBeDisabled();
    expect(canvas.getByRole("button", { name: "Soft" })).toBeDisabled();
    expect(canvas.getByRole("button", { name: "Round" })).toBeDisabled();
    expect(canvas.getByRole("button", { name: "Pill" })).toBeDisabled();
    expect(canvas.getByRole("button", { name: "Compact" })).toBeDisabled();
    expect(canvas.getByRole("button", { name: "Regular" })).toBeDisabled();
    expect(canvas.getByRole("button", { name: "Spacious" })).toBeDisabled();
  },
};
