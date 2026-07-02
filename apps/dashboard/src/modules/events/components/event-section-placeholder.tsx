import { useTranslation } from "@runsheet/i18n";
import type { LucideIcon } from "lucide-react";
import { UnfinishedRouteState } from "@/components/routing/unfinished-route-state";
import { useActiveEvent } from "@/modules/events/context/event-context";

type EventSectionPlaceholderProps = {
  title: string;
  description: string;
  icon: LucideIcon;
};

/** Placeholder shown for event sections that aren't built yet. */
export const EventSectionPlaceholder = ({
  title,
  description,
  icon,
}: EventSectionPlaceholderProps) => {
  const t = useTranslation();
  const { workspaceSlug } = useActiveEvent();

  return (
    <UnfinishedRouteState
      eyebrow={t("events.shell.placeholder.eyebrow")}
      title={title}
      description={description}
      icon={icon}
      workspaceSlug={workspaceSlug}
      backLabel={t("events.placeholder.backToEvents")}
    />
  );
};
