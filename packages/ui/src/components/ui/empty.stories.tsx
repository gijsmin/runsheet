import type { Meta, StoryObj } from "@storybook/react-vite";
import { CalendarPlusIcon } from "lucide-react";
import { Button } from "./button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "./empty";

const meta = {
  title: "UI/Primitives/Empty",
  component: Empty,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof Empty>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <Empty className="w-96 border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <CalendarPlusIcon />
        </EmptyMedia>
        <EmptyTitle>No events yet</EmptyTitle>
        <EmptyDescription>
          Create your first event to start building run sheets, inviting
          attendees, and managing check-in.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button>Create event</Button>
      </EmptyContent>
    </Empty>
  ),
};
