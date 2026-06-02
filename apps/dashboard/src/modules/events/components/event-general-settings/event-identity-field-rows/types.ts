import type { KeyboardEvent } from "react";
import type { useEventSettingsForm } from "@/modules/events/hooks/use-event-settings-form";
import type { EventSettingsField } from "@/modules/events/lib/event-settings-autosave";

export type EventIdentityFormState = ReturnType<typeof useEventSettingsForm>;

export const handleInputKeyDown =
  ({
    commitField,
    field,
    resetField,
  }: {
    commitField: EventIdentityFormState["commitField"];
    field: "name" | "slug" | "location";
    resetField: EventIdentityFormState["resetField"];
  }) =>
  (keyEvent: KeyboardEvent<HTMLInputElement>) => {
    if (keyEvent.key === "Enter") {
      keyEvent.preventDefault();
      void commitField(field);
    } else if (keyEvent.key === "Escape") {
      keyEvent.preventDefault();
      resetField(field);
    }
  };

export type EventIdentityTextField = Extract<
  EventSettingsField,
  "name" | "location"
>;
