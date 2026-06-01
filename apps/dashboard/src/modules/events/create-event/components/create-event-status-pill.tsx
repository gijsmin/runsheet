import { useTranslation } from "@runsheet/i18n";
import { cn } from "@runsheet/ui/lib/utils";
import { useEffect, useMemo } from "react";
import { useRouteShell } from "@/components/shell/route-shell/provider";
import type { CreateEventReadiness } from "../types";

type VisibleReadiness = "validation" | "ready" | "items";

const VISIBLE_STATES: ReadonlyArray<CreateEventReadiness> = [
  "validation",
  "ready",
  "items",
];

const DOT_CLASSES: Record<VisibleReadiness, string> = {
  validation: "bg-status-red-fg ring-2 ring-status-red-fg/15",
  ready: "bg-status-green-fg ring-2 ring-status-green-fg/15",
  items: "bg-status-green-fg ring-2 ring-status-green-fg/15",
};

type CreateEventStatusPillProps = {
  readiness: CreateEventReadiness;
};

/** Topbar readiness pill mounted into the route-shell secondary slot — only visible for actionable states. */
export const CreateEventStatusPill = ({
  readiness,
}: CreateEventStatusPillProps) => {
  const { setSlot } = useRouteShell();
  const t = useTranslation();

  const node = useMemo(() => {
    if (!VISIBLE_STATES.includes(readiness)) return null;
    const visible = readiness as VisibleReadiness;
    const dotClass = DOT_CLASSES[visible];
    const label = t(`events.create.status.${visible}`);
    return (
      <span className="inline-flex h-6 items-center gap-2 rounded-full border border-dashed border-border-3 px-2.5 text-xs text-text-3">
        <span className={cn("size-1.5 rounded-full", dotClass)} />
        {label}
      </span>
    );
  }, [readiness, t]);

  useEffect(() => {
    setSlot("secondary", "create-event-status-pill", node);
    return () => setSlot("secondary", "create-event-status-pill", null);
  }, [node, setSlot]);

  return null;
};
