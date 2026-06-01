import { cn } from "@runsheet/ui/lib/utils";
import type { LucideIcon } from "lucide-react";

type SectionPlaceholderRowProps = {
  icon: LucideIcon;
  title: string;
  hint: string;
  className?: string;
};

/** Placeholder row used inside create-event Dates/Guestlists/Items cards. */
export const SectionPlaceholderRow = ({
  icon: Icon,
  title,
  hint,
  className,
}: SectionPlaceholderRowProps) => (
  <div className={cn("flex items-center gap-3 px-6 py-5 text-xs", className)}>
    <div className="grid size-7 place-items-center rounded-md bg-surface-3 text-text-3">
      <Icon aria-hidden="true" className="size-4" />
    </div>
    <div className="min-w-0">
      <div className="font-medium text-text-2">{title}</div>
      <div className="text-text-4">{hint}</div>
    </div>
  </div>
);
