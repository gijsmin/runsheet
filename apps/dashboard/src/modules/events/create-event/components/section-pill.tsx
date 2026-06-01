import { cn } from "@runsheet/ui/lib/utils";

type SectionPillProps = {
  variant: "required" | "optional";
  children: string;
};

/** Required/Optional badge used in create-event section headers (v13 design §2). */
export const SectionPill = ({ variant, children }: SectionPillProps) => (
  <span
    className={cn(
      "inline-flex h-5 items-center gap-1 rounded-full px-2 text-or font-medium tracking-wide whitespace-nowrap",
      variant === "required"
        ? "bg-status-red-soft text-status-red-fg border border-status-red-fg/20"
        : "border border-dashed border-border-3 text-text-3",
    )}
  >
    {children}
  </span>
);
