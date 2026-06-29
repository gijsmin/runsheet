import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@runsheet/ui/components/ui/sheet";
import type { ReactNode } from "react";

/**
 * The bottom-sheet shell for the mobile editor — rounded top, drag handle, a
 * title/subtitle header (with an optional leading icon), internal scroll, and
 * safe-area bottom padding. Mirrors the `AllocationCellSheet` pattern so every
 * editor sheet looks and behaves consistently.
 */
export const EditorBottomSheet = ({
  open,
  onOpenChange,
  title,
  subtitle,
  icon,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  children: ReactNode;
}) => (
  <Sheet open={open} onOpenChange={onOpenChange}>
    <SheetContent
      side="bottom"
      showCloseButton={false}
      className="flex max-h-[85vh] flex-col gap-0 rounded-t-2xl border-border-1 p-0"
    >
      <div
        className="mx-auto mt-2.5 h-1.5 w-9 shrink-0 rounded-full bg-muted-foreground/30"
        aria-hidden="true"
      />
      <div className="shrink-0 border-border-1 border-b px-4 py-3">
        <div className="flex items-center gap-2.5">
          {icon ? (
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-text-3">
              {icon}
            </span>
          ) : null}
          <SheetTitle className="font-semibold text-base text-text-1">
            {title}
          </SheetTitle>
        </div>
        {subtitle ? (
          <SheetDescription className="mt-0.5 text-text-3 text-xs">
            {subtitle}
          </SheetDescription>
        ) : null}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto pb-[max(1rem,env(safe-area-inset-bottom))]">
        {children}
      </div>
    </SheetContent>
  </Sheet>
);
