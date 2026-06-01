import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ReactNode } from "react";
import { type UseFormReturn, useForm } from "react-hook-form";
import type { GuestlistRef } from "@/modules/items/components/item-rules-section-shared";
import { ItemVisibilitySection } from "@/modules/items/components/item-visibility-section";
import type { ItemDraft } from "@/modules/items/components/types";

type StoryArgs = {
  draft: ItemDraft;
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

const StatefulSection = ({ draft, guestlists, disabled }: StoryArgs) => (
  <div className="w-[min(680px,calc(100vw-2rem))] overflow-hidden rounded-lg border border-border-1 bg-surface">
    <FormHarness defaultValues={draft}>
      {(form) => (
        <ItemVisibilitySection
          form={form}
          guestlists={guestlists}
          disabled={disabled}
        />
      )}
    </FormHarness>
  </div>
);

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
  title: "Dashboard/Items/ItemVisibilitySection",
  component: StatefulSection,
  args: {
    draft: baseDraft,
    guestlists,
    disabled: false,
  },
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof StatefulSection>;

export default meta;

type Story = StoryObj<typeof meta>;

export const AllGuestlists: Story = {};

export const Selected: Story = {
  args: {
    draft: {
      ...baseDraft,
      guestlistScope: "selected",
      selectedGuestlistIds: ["guestlist_vip", "guestlist_press"],
    },
  },
};
