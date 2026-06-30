import {
  DEFAULT_TEMPLATE_STYLE,
  type TemplateStyleConfiguration,
  type TemplateType,
} from "@runsheet/validation";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect } from "storybook/test";
import { PropertiesPanel } from "@/modules/templates/editor/components/properties-panel";

const StatefulPanel = ({
  initialType,
  disabled,
}: {
  initialType: TemplateType;
  disabled: boolean;
}) => {
  const [style, setStyle] = useState<TemplateStyleConfiguration>(
    DEFAULT_TEMPLATE_STYLE,
  );
  const [type, setType] = useState<TemplateType>(initialType);
  return (
    <div className="h-[640px] w-[384px] overflow-hidden border-border-1 border-l bg-surface">
      <PropertiesPanel
        style={style}
        onStyleChange={setStyle}
        typeValue={type}
        onTypeChange={setType}
        typeLocked
        disabled={disabled}
        referencedCount={2}
        lastSavedAt="2026-06-29T12:00:00.000Z"
      />
    </div>
  );
};

const meta = {
  title: "Dashboard/Templates/PropertiesPanel",
  component: StatefulPanel,
  args: { initialType: "briefing_page", disabled: false },
  parameters: { layout: "centered" },
} satisfies Meta<typeof StatefulPanel>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Styles-only: the panel no longer has a "Selected block" tab and is stable
 *  regardless of any block selection. */
export const StylesOnly: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Template styles")).toBeInTheDocument();
    await expect(
      canvas.getByText(
        "Applies to the whole briefing page. Select a section to edit it on its own.",
      ),
    ).toBeInTheDocument();
    await expect(canvas.getByText("Page background")).toBeInTheDocument();
    await expect(canvas.getByText("Content background")).toBeInTheDocument();
    // The bottom Template metadata block is present.
    await expect(canvas.getByText("Referenced by")).toBeInTheDocument();
    await expect(canvas.getByText("Last saved")).toBeInTheDocument();
    // The Selected block tab has been removed from the permanent panel.
    expect(canvas.queryByText("Selected block")).toBeNull();
    expect(canvas.queryByRole("tab")).toBeNull();
  },
};
