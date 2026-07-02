import { WorkspacePaneBody } from "@runsheet/ui/components/layout/workspace";
import type { UseFormReturn } from "react-hook-form";
import { ItemDetailsForm } from "@/modules/items/components/item-details-form";
import { ItemRulesTab } from "@/modules/items/components/item-rules-tab";
import type {
  EventDateOption,
  GuestlistOption,
  ItemDraft,
  ItemTab,
} from "@/modules/items/components/types";

export const ItemEditorBody = ({
  disabled,
  eventDates,
  form,
  guestlists,
  tab,
}: {
  disabled: boolean;
  eventDates: ReadonlyArray<EventDateOption>;
  form: UseFormReturn<ItemDraft>;
  guestlists: ReadonlyArray<GuestlistOption>;
  tab: ItemTab;
}) => (
  <WorkspacePaneBody>
    {tab === "details" ? (
      <ItemDetailsForm control={form.control} disabled={disabled} />
    ) : (
      <ItemRulesTab
        form={form}
        eventDates={eventDates}
        guestlists={guestlists}
        disabled={disabled}
      />
    )}
  </WorkspacePaneBody>
);
