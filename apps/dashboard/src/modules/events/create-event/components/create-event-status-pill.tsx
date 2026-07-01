import { useTranslation } from "@runsheet/i18n";
import { cn } from "@runsheet/ui/lib/utils";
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

/** Readiness pill visible for actionable states. */
export const CreateEventStatusPill = ({
  readiness,
}: CreateEventStatusPillProps) => {
  const t = useTranslation();

  if (!VISIBLE_STATES.includes(readiness)) return null;

  const visible = readiness as VisibleReadiness;
  return (
    <span className="inline-flex h-6 items-center gap-2 rounded-full border border-dashed border-border-3 px-2.5 text-xs text-text-3">
      <span className={cn("size-1.5 rounded-full", DOT_CLASSES[visible])} />
      {t(`events.create.status.${visible}`)}
    </span>
  );
};
