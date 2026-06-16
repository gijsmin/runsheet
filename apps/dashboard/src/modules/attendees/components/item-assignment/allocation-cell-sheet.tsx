import {
  Sheet,
  SheetContent,
  SheetTitle,
} from "@runsheet/ui/components/ui/sheet";
import type { ReactNode } from "react";

/**
 * Mobile bottom-sheet wrapper for an allocation cell's details. Renders the SAME
 * inner content as the desktop popover (passed as `children`, with
 * `variant="sheet"`), anchored to the bottom with a drag handle, rounded top,
 * backdrop, internal scroll, and safe-area bottom padding. The content keeps its
 * own close button (which drives `onOpenChange`), so the sheet's built-in close
 * is suppressed. The hidden `SheetTitle` (the item name) keeps the dialog
 * accessible while the visible title lives in the shared content header.
 */
export const AllocationCellSheet = ({
  open,
  onOpenChange,
  title,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Accessible sheet title (the item name) for screen readers. */
  title: string;
  children: ReactNode;
}) => (
  <Sheet open={open} onOpenChange={onOpenChange}>
    <SheetContent
      side="bottom"
      showCloseButton={false}
      className="flex max-h-[85vh] flex-col gap-0 rounded-t-2xl border-border-1 p-0"
    >
      {/* Drag handle (decorative — the sheet dismisses via backdrop / close / Esc). */}
      <div
        className="mx-auto mt-2.5 h-1.5 w-9 shrink-0 rounded-full bg-muted-foreground/30"
        aria-hidden="true"
      />
      <SheetTitle className="sr-only">{title}</SheetTitle>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        {children}
      </div>
    </SheetContent>
  </Sheet>
);
