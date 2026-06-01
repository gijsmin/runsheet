import type { Meta, StoryObj } from "@storybook/react-vite";
import { UrlSlugPreview } from "@/components/data-display/url-slug-preview";

const meta = {
  title: "Dashboard/Data Display/UrlSlugPreview",
  component: UrlSlugPreview,
  args: {
    prefix: "/events/",
    currentLabel: "Current",
    currentSlug: "summer-2025",
    newLabel: "New",
    newSlug: "summer-2026",
  },
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof UrlSlugPreview>;

export default meta;

type Story = StoryObj<typeof meta>;

export const EventSlugChange: Story = {};

export const WorkspaceSlugChange: Story = {
  args: {
    prefix: "app.runsheet.events/",
    currentLabel: "Current",
    currentSlug: "northstar-events",
    newLabel: "New",
    newSlug: "northstar-events-2026",
    showFullUrlTitle: true,
  },
};

export const LongSlug: Story = {
  args: {
    currentSlug: "a-very-long-event-slug-that-might-wrap-to-the-next-line",
    newSlug: "another-very-long-event-slug-that-also-wraps",
  },
};
