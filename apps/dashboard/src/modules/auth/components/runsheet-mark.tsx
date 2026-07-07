import { cn } from "@runsheet/ui/lib/utils";

type Size = "sm" | "md";

const SIZE_CLASSES: Record<Size, string> = {
  sm: "size-6",
  md: "size-9",
};

/** Small Runsheet logo mark for auth surfaces. */
export const RunsheetMark = ({
  size = "md",
  className,
}: {
  size?: Size;
  className?: string;
}) => (
  <img
    src="/runsheet-mark-black.svg"
    alt=""
    aria-hidden="true"
    className={cn("inline-block shrink-0", SIZE_CLASSES[size], className)}
  />
);
