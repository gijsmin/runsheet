import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
  FieldTitle,
} from "./field";
import { Input } from "./input";
import { Textarea } from "./textarea";

const meta = {
  title: "UI/Primitives/Field",
  component: Field,
  parameters: {
    layout: "padded",
  },
  tags: ["autodocs"],
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Field>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <Field>
      <FieldLabel htmlFor="workspace-name">Workspace name</FieldLabel>
      <Input id="workspace-name" placeholder="Acme Events" />
      <FieldDescription>
        Shown to attendees on confirmation emails.
      </FieldDescription>
    </Field>
  ),
};

export const WithError: Story = {
  render: () => (
    <Field data-invalid="true">
      <FieldLabel htmlFor="contact-email">Contact email</FieldLabel>
      <Input
        id="contact-email"
        type="email"
        aria-invalid
        defaultValue="not-an-email"
      />
      <FieldError>Enter a valid email address.</FieldError>
    </Field>
  ),
};

export const Disabled: Story = {
  render: () => (
    <Field data-disabled="true">
      <FieldLabel htmlFor="workspace-slug">Workspace URL</FieldLabel>
      <Input id="workspace-slug" defaultValue="acme-events" disabled />
      <FieldDescription>The URL is locked after launch.</FieldDescription>
    </Field>
  ),
};

export const Horizontal: Story = {
  render: () => (
    <Field orientation="horizontal">
      <FieldContent>
        <FieldTitle>Send reminders</FieldTitle>
        <FieldDescription>
          Email attendees 24 hours before the event.
        </FieldDescription>
      </FieldContent>
      <Input id="reminder-hours" size="sm" defaultValue="24" className="w-16" />
    </Field>
  ),
};

export const Group: Story = {
  render: () => (
    <FieldGroup>
      <Field>
        <FieldLabel htmlFor="event-name">Event name</FieldLabel>
        <Input id="event-name" placeholder="Spring product launch" />
      </Field>
      <Field>
        <FieldLabel htmlFor="event-notes">Door notes</FieldLabel>
        <Textarea
          id="event-notes"
          placeholder="Add a note for the door team…"
        />
        <FieldDescription>
          Visible to staff scanning attendees in.
        </FieldDescription>
      </Field>
    </FieldGroup>
  ),
};

export const FieldSetWithLegend: Story = {
  render: () => (
    <FieldSet>
      <FieldLegend>Organizer details</FieldLegend>
      <FieldDescription>
        We use these to reach you about the event.
      </FieldDescription>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="organizer-name">Full name</FieldLabel>
          <Input id="organizer-name" placeholder="Jordan Rivera" />
        </Field>
        <FieldSeparator />
        <Field>
          <FieldLabel htmlFor="organizer-email">Email</FieldLabel>
          <Input
            id="organizer-email"
            type="email"
            placeholder="you@company.com"
          />
        </Field>
      </FieldGroup>
    </FieldSet>
  ),
};
