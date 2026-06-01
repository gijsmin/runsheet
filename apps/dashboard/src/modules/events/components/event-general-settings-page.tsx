import { canEditEventSettings } from "@/lib/permissions";
import { EventGeneralSettingsView } from "@/modules/events/components/event-general-settings-view";
import { useActiveEvent } from "@/modules/events/context/event-context";
import { useEventSettingsForm } from "@/modules/events/hooks/use-event-settings-form";

/** Settings → General container: active event context + autosave form; delegates rendering to EventGeneralSettingsView. */
export const EventGeneralSettingsPage = () => {
  const { event, workspaceSlug, isArchived } = useActiveEvent();
  const canEdit = canEditEventSettings(event.permissions) && !isArchived;
  const formState = useEventSettingsForm({ canEdit, event, workspaceSlug });

  return (
    <EventGeneralSettingsView
      event={event}
      workspaceSlug={workspaceSlug}
      isArchived={isArchived}
      canEdit={canEdit}
      formState={formState}
    />
  );
};
