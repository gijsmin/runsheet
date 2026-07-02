import type { useEventSettingsForm } from "@/modules/events/hooks/use-event-settings-form";
import type { EventSettingsField } from "@/modules/events/lib/event-settings-autosave";

export type EventIdentityFormState = ReturnType<typeof useEventSettingsForm>;

export type EventIdentityTextField = Extract<
  EventSettingsField,
  "name" | "location"
>;
