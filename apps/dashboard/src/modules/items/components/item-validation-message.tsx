import { cn } from "@runsheet/ui/lib/utils";
import type { ReactNode } from "react";

/** Inline form validation message for item editor surfaces. Renders with `role="alert"` so screen readers announce content on update. */
export const ItemValidationMessage = ({
  children,
  className,
}: {
  children: ReactNode;
  className?: string | undefined;
}) => (
  <p
    role="alert"
    className={cn("text-destructive text-xs leading-snug", className)}
  >
    {children}
  </p>
);
