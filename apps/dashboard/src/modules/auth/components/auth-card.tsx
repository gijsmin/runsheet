import { cn } from "@runsheet/ui/lib/utils";
import type { ReactNode } from "react";

type Size = "md" | "wide";

const SIZE_CLASSES: Record<Size, string> = {
  md: "sm:max-w-auth-md",
  wide: "sm:max-w-auth-wide",
};

/** Centered card for auth and invitation surfaces without the mobile shell frame. */
export const AuthCard = ({
  children,
  className,
  dataRoute,
  size = "md",
}: {
  children: ReactNode;
  className?: string;
  dataRoute?: string;
  size?: Size;
}) => (
  <div
    data-route={dataRoute}
    className={cn(
      "w-full max-w-full border-0 bg-transparent p-0 shadow-none",
      "sm:rounded-auth-card sm:border sm:bg-card sm:px-9 sm:pt-9 sm:pb-7 sm:shadow-[var(--shadow-card-auth)]",
      "sm:dark:border-border-3",
      "animate-fade-up text-card-foreground",
      SIZE_CLASSES[size],
      className,
    )}
  >
    {children}
  </div>
);
