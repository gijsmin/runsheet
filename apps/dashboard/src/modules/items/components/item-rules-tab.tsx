import type { UseFormReturn } from "react-hook-form";
import { ItemAssignmentRulesSection } from "@/modules/items/components/item-assignment-rules-section";
import { ItemAvailabilitySection } from "@/modules/items/components/item-availability-section";
import { ItemLimitsSection } from "@/modules/items/components/item-limits-section";
import type {
  EventDateRef,
  GuestlistRef,
} from "@/modules/items/components/item-rules-section-shared";
import { ItemVisibilitySection } from "@/modules/items/components/item-visibility-section";
import type { ItemDraft } from "@/modules/items/components/types";

interface ItemRulesTabProps {
  form: UseFormReturn<ItemDraft>;
  eventDates: ReadonlyArray<EventDateRef>;
  guestlists: ReadonlyArray<GuestlistRef>;
  disabled?: boolean | undefined;
}

/** Rules tab composition: assignment, availability, limits, visibility. */
export const ItemRulesTab = ({
  form,
  eventDates,
  guestlists,
  disabled = false,
}: ItemRulesTabProps) => (
  <div className="flex flex-col">
    <ItemAssignmentRulesSection form={form} disabled={disabled} />
    <ItemAvailabilitySection
      form={form}
      eventDates={eventDates}
      disabled={disabled}
    />
    <ItemLimitsSection
      form={form}
      eventDates={eventDates}
      disabled={disabled}
    />
    <ItemVisibilitySection
      form={form}
      guestlists={guestlists}
      disabled={disabled}
    />
  </div>
);
