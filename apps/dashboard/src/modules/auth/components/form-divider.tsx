import { cn } from "@runsheet/ui/lib/utils";

/** "OR"-style divider used between alternate auth form actions. */
export const FormDivider = ({
  label,
  className,
}: {
  label: string;
  className?: string;
}) => (
  <div
    aria-hidden="true"
    className={cn(
      "my-3.5 flex items-center gap-2.5 text-or uppercase tracking-wider text-text-4",
      className,
    )}
  >
    <span className="h-px flex-1 bg-form-divider" />
    <span>{label}</span>
    <span className="h-px flex-1 bg-form-divider" />
  </div>
);
