import { useTranslation } from "@runsheet/i18n";
import { cn } from "@runsheet/ui/lib/utils";
import type * as React from "react";

type QuickAddTrayProps = React.ComponentPropsWithoutRef<"div">;

/** Tray of quick-add chip buttons used inside create-event cards. */
export const QuickAddTray = ({
  children,
  className,
  ...props
}: QuickAddTrayProps) => {
  const t = useTranslation();
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-2 bg-surface-2 px-4 py-3 border-t border-border-1",
        className,
      )}
      {...props}
    >
      <span className="mr-1 text-xs text-text-3">
        {t("events.create.trayAddLabel")}
      </span>
      {children}
    </div>
  );
};
