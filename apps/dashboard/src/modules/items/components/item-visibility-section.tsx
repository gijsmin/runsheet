import { useTranslation } from "@runsheet/i18n";
import { Checkbox } from "@runsheet/ui/components/ui/checkbox";
import { cn } from "@runsheet/ui/lib/utils";
import { useId } from "react";
import { Controller, type UseFormReturn } from "react-hook-form";
import {
  type GuestlistRef,
  InfoNote,
  invalidWhen,
  RuleValidationMessage,
  Section,
  SegmentedControl,
  toggleId,
} from "@/modules/items/components/item-rules-section-shared";
import type {
  ItemDraft,
  ItemGuestlistScope,
} from "@/modules/items/components/types";

/**
 * Visibility section of the Rules tab: guestlist-targeting toggle and picker.
 * i18n keys remain under `items.rules.guestlists.*` until a separate rename pass.
 */
export const ItemVisibilitySection = ({
  form,
  guestlists,
  disabled,
}: {
  form: UseFormReturn<ItemDraft>;
  guestlists: ReadonlyArray<GuestlistRef>;
  disabled: boolean;
}) => {
  const t = useTranslation();
  const assignableToAttendees = form.watch("assignableToAttendees");
  const guestlistScope = form.watch("guestlistScope");
  const selectedGuestlistIds = form.watch("selectedGuestlistIds");
  const guestlistError = invalidWhen(
    assignableToAttendees &&
      guestlistScope === "selected" &&
      selectedGuestlistIds.length === 0,
    t("items.rules.guestlists.selectedRequired"),
  );

  return (
    <Section
      title={t("items.rules.guestlists.title")}
      help={
        assignableToAttendees
          ? t("items.rules.guestlists.helpAssignable")
          : t("items.rules.guestlists.helpNonAssignable")
      }
      rightControl={
        assignableToAttendees ? (
          <Controller
            control={form.control}
            name="guestlistScope"
            render={({ field }) => (
              <SegmentedControl
                ariaLabel={t("items.rules.guestlists.title")}
                value={field.value}
                disabled={disabled}
                onChange={(next: ItemGuestlistScope) => field.onChange(next)}
                options={[
                  {
                    value: "all",
                    label: t("items.rules.guestlists.all"),
                  },
                  {
                    value: "selected",
                    label: t("items.rules.guestlists.selected"),
                  },
                ]}
              />
            )}
          />
        ) : null
      }
    >
      {assignableToAttendees ? (
        guestlistScope === "all" ? (
          <InfoNote message={t("items.rules.guestlists.allNote")} />
        ) : (
          <Controller
            control={form.control}
            name="selectedGuestlistIds"
            render={({ field }) => (
              <GuestlistPicker
                guestlists={guestlists}
                selected={field.value}
                disabled={disabled}
                onToggle={(id, next) => {
                  field.onChange(toggleId(field.value, id, next));
                }}
              />
            )}
          />
        )
      ) : (
        <InfoNote message={t("items.rules.guestlists.hiddenNote")} />
      )}
      {guestlistError ? (
        <RuleValidationMessage message={guestlistError} />
      ) : null}
    </Section>
  );
};

const GuestlistPicker = ({
  guestlists,
  selected,
  disabled,
  onToggle,
}: {
  guestlists: ReadonlyArray<GuestlistRef>;
  selected: string[];
  disabled: boolean;
  onToggle: (id: string, next: boolean) => void;
}) => {
  const t = useTranslation();
  if (guestlists.length === 0) {
    return <InfoNote message={t("items.guestlists.noneAvailable")} />;
  }
  return (
    <div className="overflow-hidden rounded-md border border-border-1">
      {guestlists.map((guestlist) => (
        <GuestlistPickerRow
          key={guestlist.id}
          guestlist={guestlist}
          checked={selected.includes(guestlist.id)}
          disabled={disabled}
          onToggle={(next) => onToggle(guestlist.id, next)}
        />
      ))}
    </div>
  );
};

const GuestlistPickerRow = ({
  guestlist,
  checked,
  disabled,
  onToggle,
}: {
  guestlist: GuestlistRef;
  checked: boolean;
  disabled: boolean;
  onToggle: (next: boolean) => void;
}) => {
  const id = useId();
  return (
    <label
      htmlFor={id}
      className={cn(
        "flex items-center gap-3 border-border-1 border-b bg-surface px-3 py-2 last:border-b-0 hover:bg-surface-2",
        disabled && "cursor-not-allowed opacity-60",
      )}
    >
      <Checkbox
        id={id}
        checked={checked}
        onCheckedChange={(next) => onToggle(next === true)}
        disabled={disabled}
      />
      <span
        className="size-2 shrink-0 rounded-full"
        style={{
          background: guestlist.color ?? "var(--surface-3)",
        }}
        aria-hidden="true"
      />
      <span className="min-w-0 flex-1 truncate font-medium text-foreground text-sm">
        {guestlist.name}
      </span>
      {guestlist.activeCount != null ? (
        <span className="text-text-3 text-xs">{guestlist.activeCount}</span>
      ) : null}
    </label>
  );
};
