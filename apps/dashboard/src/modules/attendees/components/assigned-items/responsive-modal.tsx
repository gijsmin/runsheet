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
  desktopQuery = WORKSPACE_DESKTOP_QUERY,
}: {
  open: boolean;
  onOpenChange: (next: boolean) => void;
  ariaTitle: string;
  children: ReactNode;
  className?: string | undefined;
  sheetClassName?: string | undefined;
  /** Media query that switches to the centered dialog. Defaults to the
   * workspace desktop query; the assign dialog narrows it to `sm` so only true
   * mobile (`max-sm`) gets the bottom sheet. */
  desktopQuery?: string | undefined;
}) => {
  const isDesktop = useMediaQuery(desktopQuery);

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
        <span
          className="mx-auto mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-border-3"
          aria-hidden
        />
        <SheetTitle className="sr-only">{ariaTitle}</SheetTitle>
        {children}
      </SheetContent>
    </Sheet>
  );
};
