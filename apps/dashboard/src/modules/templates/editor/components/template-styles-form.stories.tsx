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
    // Page background is the only editable colour: pick a preset swatch and
    // confirm the row header reflects the new value.
    await userEvent.click(canvas.getByLabelText("#F1F5F9"));
    await expect(canvas.getByText("#F1F5F9")).toBeInTheDocument();
    // The accent / surface / layout controls have been removed from the panel.
    expect(canvas.queryByText("Accent color")).toBeNull();
    expect(canvas.queryByText("Content background")).toBeNull();
    expect(canvas.queryByText("Content width")).toBeNull();
    expect(canvas.queryByText("Padding density")).toBeNull();
  },
};

export const TypeLocked: Story = {
  args: { typeLocked: true },
};

export const Disabled: Story = {
  args: { disabled: true },
};
