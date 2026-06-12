import { cn } from "@runsheet/ui/lib/utils";
import { Link } from "@tanstack/react-router";
import { eventSwatchClassName } from "@/modules/events/lib/format-event-display";

export const ActivityEventBadge = ({
  event,
  workspaceSlug,
}: {
  event: { id: string; slug: string; name: string };
  workspaceSlug: string;
}) => (
  <Link
    to="/$workspaceSlug/events/$eventSlug"
    params={{ workspaceSlug, eventSlug: event.slug }}
    className="inline-flex min-w-0 items-center gap-1.5 rounded border border-border-2 px-1.5 py-0.5 text-or text-text-2 hover:bg-muted hover:text-foreground"
    onClick={(clickEvent) => clickEvent.stopPropagation()}
  >
    <span
      className={cn(
        "inline-block size-2 shrink-0 rounded-[2px]",
        eventSwatchClassName(event.id),
      )}
      aria-hidden="true"
    />
    <span className="truncate">{event.name}</span>
  </Link>
);
