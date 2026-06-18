import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "./button";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "./popover";

const meta = {
  title: "UI/Primitives/Popover",
  component: Popover,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof Popover>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <Popover defaultOpen>
      <PopoverTrigger
        render={<Button variant="outline">Event details</Button>}
      />
      <PopoverContent>
        <PopoverHeader>
          <PopoverTitle>Spring Product Launch</PopoverTitle>
          <PopoverDescription>
            Thursday, March 12 · 6:00 PM at the Riverside Pavilion.
          </PopoverDescription>
        </PopoverHeader>
        <div className="flex justify-end gap-2">
          <Button variant="outline" size="sm">
            View runsheet
          </Button>
          <Button size="sm">Edit</Button>
        </div>
      </PopoverContent>
    </Popover>
  ),
};
