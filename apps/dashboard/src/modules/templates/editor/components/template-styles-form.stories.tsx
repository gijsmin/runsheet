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
};

const StatefulForm = ({ typeLocked, disabled, initialType }: StoryArgs) => {
  const [value, setValue] = useState<TemplateStyleConfiguration>(
    DEFAULT_TEMPLATE_STYLE,
  );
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
  args: { typeLocked: false, disabled: false, initialType: "briefing_page" },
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
    // Content background + layout sliders stay removed.
    expect(canvas.queryByText("Content background")).toBeNull();
    expect(canvas.queryByText("Content width")).toBeNull();
  },
};

export const TypeLocked: Story = {
  args: { typeLocked: true },
};

export const Disabled: Story = {
  args: { disabled: true },
};
