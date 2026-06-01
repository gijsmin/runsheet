import { cn } from "@runsheet/ui/lib/utils";

type Size = "sm" | "md";

const SIZE_CLASSES: Record<Size, string> = {
  sm: "size-6 rounded-md text-xs",
  md: "size-9 rounded-md text-base",
};

/** Small dark logo tile with a white "A" for auth surfaces. */
export const RunsheetMark = ({
  size = "md",
  className,
}: {
  size?: Size;
  className?: string;
}) => (
  <span
    aria-hidden="true"
    className={cn(
      "inline-flex shrink-0 items-center justify-center bg-foreground font-semibold tracking-tight text-background",
      SIZE_CLASSES[size],
      className,
    )}
  >
    A
  </span>
);
