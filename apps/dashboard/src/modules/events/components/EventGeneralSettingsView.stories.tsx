import type { Meta, StoryObj } from "@storybook/react-vite";
import { useForm } from "react-hook-form";
import { fn } from "storybook/test";
import { EventGeneralSettingsView } from "@/modules/events/components/event-general-settings-view";
import type { ActiveEvent } from "@/modules/events/context/event-context";
import type {
  EventSettingsFormValues,
  useEventSettingsForm,
} from "@/modules/events/hooks/use-event-settings-form";
import {
  STORYBOOK_EVENT_PERMISSIONS,
  STORYBOOK_ROUTE,
} from "@/storybook/mocks/data";
import {
  createMockEvent,
  createMockWorkspace,
} from "@/storybook/mocks/factories";

const workspace = createMockWorkspace({
  name: "Northstar Events",
  slug: "northstar-events",
});

const event = createMockEvent({
  name: "Spring Gala 2026",
  slug: "spring-gala-2026",
  description: "Annual spring gala for the team.",
  permissions: [...STORYBOOK_EVENT_PERMISSIONS],
}) as unknown as ActiveEvent;

const archivedEvent: ActiveEvent = {
  ...event,
  status: "ARCHIVED" as ActiveEvent["status"],
};

type FormState = ReturnType<typeof useEventSettingsForm>;

type ViewWrapperProps = {
  event: ActiveEvent;
  workspaceSlug: string;
  isArchived: boolean;
  canEdit: boolean;
  savingField: FormState["savingField"];
  savedField: FormState["savedField"];
  pendingSlugDecision: FormState["pendingSlugDecision"];
};

const ViewWithMockForm = ({
  event: ev,
  workspaceSlug,
  isArchived,
  canEdit,
  savingField,
  savedField,
  pendingSlugDecision,
}: ViewWrapperProps) => {
  const form = useForm<EventSettingsFormValues>({
    defaultValues: {
      name: ev.name,
      slug: ev.slug,
      timezone: ev.timezone,
      description: ev.description ?? "",
      location: ev.location ?? "",
    },
  });
  const formState = {
    form,
    savingField,
    savedField,
    pendingSlugDecision,
    commitField: async () => undefined,
    resetField: fn(),
    clearFieldFeedback: fn(),
    cancelSlugChange: fn(),
    confirmSlugChange: fn(),
  } as unknown as FormState;
  return (
    <EventGeneralSettingsView
      event={ev}
      workspaceSlug={workspaceSlug}
      isArchived={isArchived}
      canEdit={canEdit}
      formState={formState}
    />
  );
};

const meta = {
  title: "Dashboard/Events/EventGeneralSettingsView",
  component: ViewWithMockForm,
  args: {
    event,
    workspaceSlug: workspace.slug,
    isArchived: false,
    canEdit: true,
    savingField: null,
    savedField: null,
    pendingSlugDecision: null,
  },
  parameters: {
    layout: "padded",
    app: {
      route: STORYBOOK_ROUTE,
      workspace,
      event,
    },
  },
} satisfies Meta<typeof ViewWithMockForm>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Saving: Story = {
  args: {
    savingField: "name",
  },
};

export const Saved: Story = {
  args: {
    savedField: "name",
  },
};

export const ReadOnly: Story = {
  args: {
    canEdit: false,
  },
};

export const Archived: Story = {
  args: {
    event: archivedEvent,
    isArchived: true,
    canEdit: false,
  },
};
