import { useTranslation } from "@runsheet/i18n";
import { cn } from "@runsheet/ui/lib/utils";
import type { CreateEventReadiness } from "../types";

const RED = "bg-status-red-fg ring-2 ring-status-red-fg/15";
const GREEN = "bg-status-green-fg ring-2 ring-status-green-fg/15";

/** Dot class per actionable readiness; unlisted states hide the pill entirely. */
const DOT_CLASSES = {
  validation: RED,
  ready: GREEN,
  items: GREEN,
} satisfies Partial<Record<CreateEventReadiness, string>>;

type VisibleReadiness = keyof typeof DOT_CLASSES;

type CreateEventStatusPillProps = {
  readiness: CreateEventReadiness;
};

const isVisible = (
  readiness: CreateEventReadiness,
): readiness is VisibleReadiness => readiness in DOT_CLASSES;

/** Readiness pill visible for actionable states. */
export const CreateEventStatusPill = ({
  readiness,
}: CreateEventStatusPillProps) => {
  const t = useTranslation();

  if (!isVisible(readiness)) return null;

  return (
    <span className="inline-flex h-6 items-center gap-2 rounded-full border border-dashed border-border-3 px-2.5 text-xs text-text-3">
      <span className={cn("size-1.5 rounded-full", DOT_CLASSES[readiness])} />
      {t(`events.create.status.${readiness}`)}
    </span>
  );
};
