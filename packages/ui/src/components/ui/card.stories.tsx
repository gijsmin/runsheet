import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "./button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "./card";

const meta = {
  title: "UI/Primitives/Card",
  component: Card,
  parameters: {
    layout: "padded",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof Card>;

export default meta;

type Story = StoryObj<typeof meta>;

export const SettingsCard: Story = {
  render: () => (
    <Card className="max-w-md">
      <CardHeader className="border-b">
        <CardTitle>Email notifications</CardTitle>
        <CardDescription>
          Choose how Runsheet keeps you posted about check-ins and approvals.
        </CardDescription>
        <CardAction>
          <Button variant="ghost" size="sm">
            Reset
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        Daily digests are sent at 09:00 in the event's local timezone. You can
        switch to real-time alerts for high-volume doors at any time.
      </CardContent>
      <CardFooter className="justify-end gap-2 border-t">
        <Button variant="outline">Cancel</Button>
        <Button>Save changes</Button>
      </CardFooter>
    </Card>
  ),
};

export const SummaryCard: Story = {
  render: () => (
    <Card className="max-w-xs" size="sm">
      <CardHeader>
        <CardTitle>Tonight's door</CardTitle>
        <CardDescription>Main Stage · Friday</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="font-heading text-2xl">842 / 1,000</p>
        <p className="text-muted-foreground">checked in so far</p>
      </CardContent>
    </Card>
  ),
};
