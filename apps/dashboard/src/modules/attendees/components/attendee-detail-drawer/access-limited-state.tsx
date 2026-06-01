import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { WorkspacePaneBody } from "@runsheet/ui/components/layout/workspace";
import { LockIcon } from "lucide-react";
import { AttendeeTabEmptyState } from "@/modules/attendees/components/attendee-tab-empty-state";

type AccessLimitedKind = "items" | "notes" | "activity";

type AttendeeAccessLimitedStateProps = {
  kind: AccessLimitedKind;
};

/** Renders a locked tab body when the viewer lacks that attendee permission. */
export const AttendeeAccessLimitedState = ({
  kind,
}: AttendeeAccessLimitedStateProps) => {
  const t = useTranslation();
  const copy = accessLimitedCopy(kind);
  return (
    <WorkspacePaneBody>
      <AttendeeTabEmptyState
        icon={<LockIcon aria-hidden="true" />}
        title={t(copy.title)}
        description={t(copy.description)}
      />
    </WorkspacePaneBody>
  );
};

const accessLimitedCopy = (
  kind: AccessLimitedKind,
): { title: TranslationKey; description: TranslationKey } => {
  switch (kind) {
    case "items":
      return {
        title: "attendees.items.accessLimitedTitle",
        description: "attendees.items.accessLimitedDescription",
      };
    case "notes":
      return {
        title: "attendees.notes.accessLimitedTitle",
        description: "attendees.notes.accessLimitedDescription",
      };
    case "activity":
      return {
        title: "attendees.activity.accessLimitedTitle",
        description: "attendees.activity.accessLimitedDescription",
      };
  }
};
