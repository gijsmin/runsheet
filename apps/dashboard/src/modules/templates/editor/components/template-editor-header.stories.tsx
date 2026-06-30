import { Button } from "@runsheet/ui/components/ui/button";
import type { TemplateType } from "@runsheet/validation";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { EyeIcon, MoreHorizontalIcon, Sun } from "lucide-react";
import { type ReactNode, useState } from "react";
import { expect, userEvent, within } from "storybook/test";
import { TemplateEditorHeader } from "@/modules/templates/editor/components/template-editor-header";

type StoryArgs = {
  isNew: boolean;
  readOnly: boolean;
  name: string;
  description: string;
  type: TemplateType;
  status: "active" | "archived" | null;
  /** Right-aligned chrome actions docked into the title row (desktop). */
  actions?: ReactNode;
};

const StatefulHeader = ({
  isNew,
  readOnly,
  name: initialName,
  description: initialDescription,
  type,
  status,
  actions,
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
      actions={actions}
    />
  );
};

/** Mock chrome actions matching the form's desktop set (Preview as · Template
 *  styles · overflow), used to lock the docked-on-the-title-row layout. */
const mockActions: ReactNode = (
  <>
    <Button type="button" size="sm" variant="ghost">
      <EyeIcon className="size-4" data-icon="inline-start" />
      Preview as
    </Button>
    <Button
      type="button"
      size="sm"
      variant="outline"
      aria-pressed
      className="border-primary text-primary hover:text-primary"
    >
      <Sun className="size-4" data-icon="inline-start" />
      Template styles
    </Button>
    <Button type="button" size="icon-sm" variant="ghost" aria-label="More">
      <MoreHorizontalIcon className="size-4" />
    </Button>
  </>
);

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
  argTypes: {
    actions: { table: { disable: true } },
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

export const WithActions: Story = {
  args: {
    type: "attendee_email",
    name: "Accreditation confirmed",
    description: "Sent automatically when an attendee is approved.",
    actions: mockActions,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // The chrome actions dock to the right of the title row.
    await expect(
      canvas.getByRole("button", { name: "Preview as" }),
    ).toBeInTheDocument();
    await expect(
      canvas.getByRole("button", { name: "Template styles" }),
    ).toBeInTheDocument();
  },
};

export const LongName: Story = {
  args: {
    name: "Arrival, access, accreditation and after-hours catering briefing for all artist guests and production crew",
    actions: mockActions,
  },
};
