import { WORKSPACE_DESKTOP_QUERY } from "@runsheet/ui/components/layout/workspace";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@runsheet/ui/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetTitle,
} from "@runsheet/ui/components/ui/sheet";
import { useMediaQuery } from "@runsheet/ui/hooks/use-media-query";
import { cn } from "@runsheet/ui/lib/utils";
import type { ReactNode } from "react";

/**
 * Renders a centered Dialog on desktop and a bottom Sheet on mobile, sharing
 * one body. Both branches expose an accessible title (`ariaTitle`, visually
 * hidden by default since the assigned-items surfaces use custom headers) and
 * manage focus + Escape/back dismissal via the underlying primitives.
 */
export const ResponsiveModal = ({
  open,
  onOpenChange,
  ariaTitle,
  children,
  className,
  sheetClassName,
}: {
  open: boolean;
  onOpenChange: (next: boolean) => void;
  ariaTitle: string;
  children: ReactNode;
  className?: string | undefined;
  sheetClassName?: string | undefined;
}) => {
  const isDesktop = useMediaQuery(WORKSPACE_DESKTOP_QUERY);

  if (isDesktop) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className={cn("gap-0 overflow-hidden p-0", className)}>
          <DialogTitle className="sr-only">{ariaTitle}</DialogTitle>
          {children}
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className={cn("gap-0 rounded-t-2xl p-0", sheetClassName)}
      >
        <SheetTitle className="sr-only">{ariaTitle}</SheetTitle>
        {children}
      </SheetContent>
    </Sheet>
  );
};
