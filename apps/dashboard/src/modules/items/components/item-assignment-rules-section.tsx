import { useTranslation } from "@runsheet/i18n";
import { Checkbox } from "@runsheet/ui/components/ui/checkbox";
import { cn } from "@runsheet/ui/lib/utils";
import { useId } from "react";
import { Controller, type UseFormReturn } from "react-hook-form";
import { Section } from "@/modules/items/components/item-rules-section-shared";
import type {
  ItemAssignmentScope,
  ItemDraft,
} from "@/modules/items/components/types";
import { scopeFromAssignmentFlags } from "@/modules/items/lib/item-rule-form";

/** Assignment section of the Rules tab: attendees/orders booleans + the derived API scope badge. */
export const ItemAssignmentRulesSection = ({
  form,
  disabled,
}: {
  form: UseFormReturn<ItemDraft>;
  disabled: boolean;
}) => {
  const t = useTranslation();
  const assignableToAttendees = form.watch("assignableToAttendees");
  const assignableToOrders = form.watch("assignableToOrders");
  return (
    <Section
      title={t("items.rules.assignment.title")}
      help={t("items.rules.assignment.help")}
    >
      <Controller
        control={form.control}
        name="assignableToAttendees"
        render={({ field }) => (
          <AssignmentCard
            checked={field.value}
            disabled={disabled}
            label={t("items.rules.assignment.attendees.label")}
            help={t("items.rules.assignment.attendees.help")}
            onChange={(next) => {
              field.onChange(next);
              form.setValue(
                "assignmentScope",
                scopeFromAssignmentFlags({
                  attendees: next,
                  orders: assignableToOrders,
                }),
                { shouldDirty: true },
              );
            }}
          />
        )}
      />
      <Controller
        control={form.control}
        name="assignableToOrders"
        render={({ field }) => (
          <AssignmentCard
            checked={field.value}
            disabled={disabled}
            label={t("items.rules.assignment.orders.label")}
            help={t("items.rules.assignment.orders.help")}
            onChange={(next) => {
              field.onChange(next);
              form.setValue(
                "assignmentScope",
                scopeFromAssignmentFlags({
                  attendees: assignableToAttendees,
                  orders: next,
                }),
                { shouldDirty: true },
              );
            }}
          />
        )}
      />
      <DerivedBadge
        attendees={assignableToAttendees}
        orders={assignableToOrders}
      />
    </Section>
  );
};

const AssignmentCard = ({
  checked,
  disabled,
  label,
  help,
  onChange,
}: {
  checked: boolean;
  disabled: boolean;
  label: string;
  help: string;
  onChange: (next: boolean) => void;
}) => {
  const id = useId();
  return (
    <label
      htmlFor={id}
      className={cn(
        "flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors",
        checked
          ? "border-brand bg-brand-soft"
          : "border-border-2 bg-surface hover:bg-surface-2",
        disabled && "cursor-not-allowed opacity-60",
      )}
    >
      <Checkbox
        id={id}
        checked={checked}
        onCheckedChange={(next) => onChange(next === true)}
        disabled={disabled}
      />
      <div className="min-w-0 flex-1">
        <span className="block font-medium text-foreground text-sm">
          {label}
        </span>
        <span className="block text-text-3 text-xs leading-snug">{help}</span>
      </div>
    </label>
  );
};

const DerivedBadge = ({
  attendees,
  orders,
}: {
  attendees: boolean;
  orders: boolean;
}) => {
  const t = useTranslation();
  const scope: ItemAssignmentScope = scopeFromAssignmentFlags({
    attendees,
    orders,
  });
  const labelKey = derivedLabelKey(scope);
  return (
    <span className="inline-flex items-center gap-2 self-start rounded-md border border-border-1 bg-surface-2 px-2 py-1 text-text-2 text-xxs">
      <span className="font-medium text-text-3 uppercase tracking-wide">
        {t("items.rules.assignment.derived")}
      </span>
      <span className="text-foreground">{t(labelKey)}</span>
    </span>
  );
};

type DerivedLabelKey =
  | "items.rules.assignment.derivedAttendees"
  | "items.rules.assignment.derivedOrders"
  | "items.rules.assignment.derivedBoth"
  | "items.rules.assignment.derivedOperational";

const derivedLabelKey = (scope: ItemAssignmentScope): DerivedLabelKey => {
  switch (scope) {
    case "ATTENDEES":
      return "items.rules.assignment.derivedAttendees";
    case "ORDERS":
      return "items.rules.assignment.derivedOrders";
    case "ATTENDEES_AND_ORDERS":
      return "items.rules.assignment.derivedBoth";
    case "OPERATIONAL":
      return "items.rules.assignment.derivedOperational";
  }
};
