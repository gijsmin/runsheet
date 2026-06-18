import type { Meta, StoryObj } from "@storybook/react-vite";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./tabs";

const meta = {
  title: "UI/Primitives/Tabs",
  component: Tabs,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
} satisfies Meta<typeof Tabs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <Tabs defaultValue="overview" className="w-80">
      <TabsList>
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="attendees">Attendees</TabsTrigger>
        <TabsTrigger value="activity">Activity</TabsTrigger>
      </TabsList>
      <TabsContent value="overview">
        Event summary, capacity, and lifecycle counts.
      </TabsContent>
      <TabsContent value="attendees">
        The full guest list grouped by status.
      </TabsContent>
      <TabsContent value="activity">
        Recent check-ins and approval activity.
      </TabsContent>
    </Tabs>
  ),
};

export const Pill: Story = {
  render: () => (
    <Tabs defaultValue="all" className="w-96">
      <TabsList variant="pill">
        <TabsTrigger value="all">All</TabsTrigger>
        <TabsTrigger value="pending">Pending</TabsTrigger>
        <TabsTrigger value="approved">Approved</TabsTrigger>
        <TabsTrigger value="declined">Declined</TabsTrigger>
      </TabsList>
      <TabsContent value="all">All attendees across every status.</TabsContent>
      <TabsContent value="pending">Attendees awaiting review.</TabsContent>
      <TabsContent value="approved">Approved attendees.</TabsContent>
      <TabsContent value="declined">Declined attendees.</TabsContent>
    </Tabs>
  ),
};

export const Line: Story = {
  render: () => (
    <Tabs defaultValue="details" className="w-80">
      <TabsList variant="line">
        <TabsTrigger value="details">Details</TabsTrigger>
        <TabsTrigger value="items">Items</TabsTrigger>
        <TabsTrigger value="notes">Notes</TabsTrigger>
      </TabsList>
      <TabsContent value="details">Attendee profile and contact.</TabsContent>
      <TabsContent value="items">Allocated passes and parking.</TabsContent>
      <TabsContent value="notes">Internal notes for this guest.</TabsContent>
    </Tabs>
  ),
};

export const Disabled: Story = {
  render: () => (
    <Tabs defaultValue="overview" className="w-80">
      <TabsList>
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="attendees">Attendees</TabsTrigger>
        <TabsTrigger value="activity" disabled>
          Activity
        </TabsTrigger>
      </TabsList>
      <TabsContent value="overview">
        Event summary, capacity, and lifecycle counts.
      </TabsContent>
      <TabsContent value="attendees">
        The full guest list grouped by status.
      </TabsContent>
    </Tabs>
  ),
};
