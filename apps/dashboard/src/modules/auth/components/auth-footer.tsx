import { cn } from "@runsheet/ui/lib/utils";
import type { ReactNode } from "react";

/** Separator-backed footer block shared by auth and invitation cards. */
export const AuthFooter = ({
  children,
  className,
}: {
  children: ReactNode;
  className?: string | undefined;
}) => (
  <div
    className={cn(
      "mt-5 border-t border-form-divider pt-4 text-xs text-text-3",
      className,
    )}
  >
    {children}
  </div>
);
