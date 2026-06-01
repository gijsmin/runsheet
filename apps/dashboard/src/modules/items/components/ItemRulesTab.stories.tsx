import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ReactNode } from "react";
import { type UseFormReturn, useForm } from "react-hook-form";
import { ItemRulesTab } from "@/modules/items/components/item-rules-tab";
import type { ItemDraft } from "@/modules/items/components/types";

type EventDateRef = {
  id: string;
  startsAt?: string | null;
  endsAt?: string | null;
  name?: string | null;
};

type GuestlistRef = {
  id: string;
  name: string;
  color?: string | null;
  activeCount?: number | null;
};

type StoryArgs = {
  draft: ItemDraft;
  eventDates: ReadonlyArray<EventDateRef>;
  guestlists: ReadonlyArray<GuestlistRef>;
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

const StatefulItemRulesTab = ({
  draft,
  eventDates,
  guestlists,
  disabled,
}: StoryArgs) => (
  <div className="w-[min(680px,calc(100vw-2rem))] overflow-hidden rounded-lg border border-border-1 bg-surface">
    <FormHarness defaultValues={draft}>
      {(form) => (
        <ItemRulesTab
          form={form}
          eventDates={eventDates}
          guestlists={guestlists}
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

const guestlists: GuestlistRef[] = [
  {
    id: "guestlist_vip",
    name: "VIP Guests",
    color: "#5E6AD2",
    activeCount: 84,
  },
  { id: "guestlist_press", name: "Press", color: "#EB5757", activeCount: 28 },
  { id: "guestlist_crew", name: "Crew", color: "#10B981", activeCount: 96 },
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
  title: "Dashboard/Items/ItemRulesTab",
  component: StatefulItemRulesTab,
  args: {
    draft: baseDraft,
    eventDates,
    guestlists,
    disabled: false,
  },
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof StatefulItemRulesTab>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const AttendeesAndOrders: Story = {
  args: {
    draft: {
      ...baseDraft,
      assignableToOrders: true,
      assignmentScope: "ATTENDEES_AND_ORDERS",
    },
  },
};

export const OperationalOnly: Story = {
  args: {
    draft: {
      ...baseDraft,
      assignableToAttendees: false,
      assignableToOrders: false,
      assignmentScope: "OPERATIONAL",
    },
  },
};

export const SelectedDates: Story = {
  args: {
    draft: {
      ...baseDraft,
      appliesToMode: "SPECIFIC_DATES",
      dateScope: "selected",
      selectedDateIds: ["date-fri", "date-sat"],
      quantityLimitMode: "TOTAL",
      quantityLimit: 80,
    },
  },
};

export const TotalLimit: Story = {
  args: {
    draft: {
      ...baseDraft,
      quantityLimitMode: "TOTAL",
      quantityLimit: 120,
    },
  },
};

export const PerDateLimitsBlankRows: Story = {
  args: {
    draft: {
      ...baseDraft,
      quantityLimitMode: "PER_DATE",
      perDateLimits: [],
    },
  },
};

export const PerDateLimitsConfigured: Story = {
  args: {
    draft: {
      ...baseDraft,
      appliesToMode: "SPECIFIC_DATES",
      dateScope: "selected",
      selectedDateIds: ["date-fri", "date-sat", "date-sun"],
      quantityLimitMode: "PER_DATE",
      perDateLimits: [
        { eventDateId: "date-fri", limit: 60 },
        { eventDateId: "date-sat", limit: 60 },
        { eventDateId: "date-sun", limit: 40 },
      ],
    },
  },
};

export const PerDateNoDatesSelected: Story = {
  args: {
    draft: {
      ...baseDraft,
      appliesToMode: "SPECIFIC_DATES",
      dateScope: "selected",
      selectedDateIds: [],
      quantityLimitMode: "PER_DATE",
      perDateLimits: [],
    },
  },
};

export const SelectedGuestlistsPicker: Story = {
  args: {
    draft: {
      ...baseDraft,
      assignableToAttendees: true,
      guestlistScope: "selected",
      selectedGuestlistIds: ["guestlist_vip", "guestlist_press"],
    },
  },
};

/**
 * The Rules tab derives its error messages from watched form state, not from
 * react-hook-form's error map; calling `form.setError` would not surface the
 * messages. This story drives the per-date invalid-zero error by seeding a 0
 * entry into `perDateLimits` while keeping all dates in scope.
 */
export const ValidationErrors: Story = {
  args: {
    draft: {
      ...baseDraft,
      quantityLimitMode: "PER_DATE",
      perDateLimits: [{ eventDateId: "date-fri", limit: 0 }],
    },
  },
};
