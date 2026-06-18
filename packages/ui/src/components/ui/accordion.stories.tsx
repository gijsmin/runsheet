import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "./accordion";

const meta = {
  title: "UI/Primitives/Accordion",
  component: Accordion,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof Accordion>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <Accordion defaultValue={["general"]} className="w-96">
      <AccordionItem value="general">
        <AccordionTrigger>General</AccordionTrigger>
        <AccordionContent>
          <p>
            Set the event name, venue, and timezone. These defaults apply to
            every run sheet and check-in station for this event.
          </p>
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="notifications">
        <AccordionTrigger>Notifications</AccordionTrigger>
        <AccordionContent>
          <p>
            Choose when operators are alerted — new submissions, approvals
            pending review, and last-minute door changes.
          </p>
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="billing">
        <AccordionTrigger>Billing</AccordionTrigger>
        <AccordionContent>
          <p>
            Manage the workspace plan, seat count, and payment method. Invoices
            are emailed to the workspace owner each month.
          </p>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  ),
};
