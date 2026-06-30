import type { TemplateType } from "@runsheet/validation";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";
import { TemplateEditorHeader } from "@/modules/templates/editor/components/template-editor-header";

type StoryArgs = {
  isNew: boolean;
  readOnly: boolean;
  name: string;
  description: string;
  type: TemplateType;
  status: "active" | "archived" | null;
};

const StatefulHeader = ({
  isNew,
  readOnly,
  name: initialName,
  description: initialDescription,
  type,
  status,
}: StoryArgs) => {
  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState(initialDescription);
  return (
    <TemplateEditorHeader
      isNew={isNew}
      readOnly={readOnly}
      name={name}
      description={description}
      type={type}
      status={status}
      onNameChange={setName}
      onDescriptionChange={setDescription}
    />
  );
};

const meta = {
  title: "Dashboard/Templates/TemplateEditorHeader",
  component: StatefulHeader,
  args: {
    isNew: false,
    readOnly: false,
    name: "Arrival & access briefing",
    description: "Sent to every accredited guest before the show.",
    type: "briefing_page",
    status: "active",
  },
  decorators: [
    (Story) => (
      <div className="w-[min(56rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-border-2 bg-canvas">
        <Story />
      </div>
    ),
  ],
  parameters: { layout: "centered" },
} satisfies Meta<typeof StatefulHeader>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Active: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const title = canvas.getByLabelText("Name");
    await userEvent.clear(title);
    await userEvent.type(title, "Backstage briefing");
    await expect(title).toHaveValue("Backstage briefing");
  },
};

export const New: Story = {
  args: {
    isNew: true,
    name: "",
    description: "",
    status: null,
  },
};

export const Archived: Story = {
  args: {
    status: "archived",
  },
};

export const EmailType: Story = {
  args: {
    type: "attendee_email",
    name: "Accreditation confirmed",
    description: "Sent automatically when an attendee is approved.",
  },
};

export const LongName: Story = {
  args: {
    name: "Arrival, access, accreditation and after-hours catering briefing for all artist guests and production crew",
  },
};
