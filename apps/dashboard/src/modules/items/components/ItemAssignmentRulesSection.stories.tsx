import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ReactNode } from "react";
import { type UseFormReturn, useForm } from "react-hook-form";
import { ItemAssignmentRulesSection } from "@/modules/items/components/item-assignment-rules-section";
import { ItemValidationMessage } from "@/modules/items/components/item-validation-message";
import type { ItemDraft } from "@/modules/items/components/types";

type StoryArgs = {
  draft: ItemDraft;
  disabled: boolean;
  showValidation: boolean;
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

const StatefulSection = ({ draft, disabled, showValidation }: StoryArgs) => (
  <div className="w-[min(680px,calc(100vw-2rem))] overflow-hidden rounded-lg border border-border-1 bg-surface">
    <FormHarness defaultValues={draft}>
      {(form) => (
        <>
          <ItemAssignmentRulesSection form={form} disabled={disabled} />
          {showValidation ? (
            <div className="px-5 pb-4">
              <ItemValidationMessage>
                Pick at least one assignment surface.
              </ItemValidationMessage>
            </div>
          ) : null}
        </>
      )}
    </FormHarness>
  </div>
);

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
  title: "Dashboard/Items/ItemAssignmentRulesSection",
  component: StatefulSection,
  args: {
    draft: baseDraft,
    disabled: false,
    showValidation: false,
  },
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof StatefulSection>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Disabled: Story = {
  args: {
    disabled: true,
  },
};

export const ValidationError: Story = {
  args: {
    draft: {
      ...baseDraft,
      assignableToAttendees: false,
      assignableToOrders: false,
      assignmentScope: "OPERATIONAL",
    },
    showValidation: true,
  },
};
