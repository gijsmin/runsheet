import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { expect, userEvent, within } from "storybook/test";
import { ItemDetailsForm } from "@/modules/items/components/item-details-form";
import type { ItemDraft } from "@/modules/items/components/types";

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

type StoryArgs = {
  draft: ItemDraft;
  disabled: boolean;
  nameError?: string | undefined;
};

const StatefulItemDetailsForm = ({ draft, disabled, nameError }: StoryArgs) => {
  const form = useForm<ItemDraft>({ defaultValues: draft });
  useEffect(() => {
    if (nameError) {
      form.setError("name", { type: "manual", message: nameError });
    } else {
      form.clearErrors("name");
    }
  }, [form, nameError]);
  return (
    <div className="w-[min(42rem,calc(100vw-2rem))] rounded-lg border border-border bg-surface p-4">
      <ItemDetailsForm control={form.control} disabled={disabled} />
    </div>
  );
};

const meta = {
  title: "Dashboard/Items/ItemDetailsForm",
  component: StatefulItemDetailsForm,
  args: {
    draft: baseDraft,
    disabled: false,
  },
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof StatefulItemDetailsForm>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Disabled: Story = {
  args: {
    disabled: true,
  },
};

export const WithValidationError: Story = {
  args: {
    draft: {
      ...baseDraft,
      name: "",
    },
    nameError: "Name is required.",
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("alert")).toHaveTextContent(
      "Name is required.",
    );
  },
};

export const LongContent: Story = {
  args: {
    draft: {
      ...baseDraft,
      name: "VIP Wristband With A Very Long Operational Label",
      description:
        "This item description is intentionally long so the form can be checked for wrapping and overflow in dense drawer layouts.",
    },
  },
};

export const EditedName: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const nameInput = canvas.getByRole("textbox", { name: /name/i });
    await userEvent.clear(nameInput);
    await userEvent.type(nameInput, "Crew Meal Voucher");
    await expect(canvas.getByDisplayValue("Crew Meal Voucher")).toBeVisible();
  },
};
