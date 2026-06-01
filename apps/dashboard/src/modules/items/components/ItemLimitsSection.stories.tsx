import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ReactNode } from "react";
import { type UseFormReturn, useForm } from "react-hook-form";
import { ItemLimitsSection } from "@/modules/items/components/item-limits-section";
import type { EventDateRef } from "@/modules/items/components/item-rules-section-shared";
import type { ItemDraft } from "@/modules/items/components/types";

type StoryArgs = {
  draft: ItemDraft;
  eventDates: ReadonlyArray<EventDateRef>;
  disabled: boolean;
};

const FormHarness = ({
  defaultValues,
  children,
}: {
  defaultValues: ItemDraft;
  children: (form: UseFormReturn<ItemDraft>) => ReactNode;
}) => {
  const form = useForm<ItemDraft>({ defaultValues });
  return <>{children(form)}</>;
};

const StatefulSection = ({ draft, eventDates, disabled }: StoryArgs) => (
  <div className="w-[min(680px,calc(100vw-2rem))] overflow-hidden rounded-lg border border-border-1 bg-surface">
    <FormHarness defaultValues={draft}>
      {(form) => (
        <ItemLimitsSection
          form={form}
          eventDates={eventDates}
          disabled={disabled}
        />
      )}
    </FormHarness>
  </div>
);

const eventDates: EventDateRef[] = [
  {
    id: "date-fri",
    startsAt: "2026-06-21T10:00:00.000Z",
    endsAt: "2026-06-21T23:00:00.000Z",
    name: null,
  },
  {
    id: "date-sat",
    startsAt: "2026-06-22T10:00:00.000Z",
    endsAt: "2026-06-22T23:00:00.000Z",
    name: null,
  },
  {
    id: "date-sun",
    startsAt: "2026-06-23T10:00:00.000Z",
    endsAt: "2026-06-23T23:00:00.000Z",
    name: null,
  },
];

const baseDraft = {
  name: "VIP Wristband",
  description: "Access credential for all VIP guest areas.",
  category: "ACCESS",
  color: "#5E6AD2",
  icon: "wristband",
  appliesToMode: "NOT_DATE_SPECIFIC",
  assignmentScope: "ATTENDEES",
  assignableToAttendees: true,
  assignableToOrders: false,
  quantityLimitMode: "UNLIMITED",
  quantityLimit: null,
  dateScope: "all",
  selectedDateIds: [],
  guestlistScope: "all",
  selectedGuestlistIds: [],
  perDateLimits: [],
  eventDateIds: [],
  guestlistIds: [],
} satisfies ItemDraft;

const meta = {
  title: "Dashboard/Items/ItemLimitsSection",
  component: StatefulSection,
  args: {
    draft: baseDraft,
    eventDates,
    disabled: false,
  },
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof StatefulSection>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Unlimited: Story = {};

export const Total: Story = {
  args: {
    draft: {
      ...baseDraft,
      quantityLimitMode: "TOTAL",
      quantityLimit: 120,
    },
  },
};

export const PerDatePlaceholder: Story = {
  args: {
    draft: {
      ...baseDraft,
      appliesToMode: "SPECIFIC_DATES",
      dateScope: "selected",
      selectedDateIds: ["date-fri", "date-sat", "date-sun"],
      quantityLimitMode: "PER_DATE",
      perDateLimits: [],
    },
  },
};
