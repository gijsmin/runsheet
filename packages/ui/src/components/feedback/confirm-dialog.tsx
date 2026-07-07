import type { ReactNode } from "react";
import { cn } from "../../lib/utils";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { Spinner } from "../ui/spinner";

type ConfirmDialogTone = "default" | "destructive";

type ConfirmDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode | undefined;
  children?: ReactNode | undefined;
  confirmLabel: ReactNode;
  cancelLabel?: ReactNode | undefined;
  tone?: ConfirmDialogTone | undefined;
  onConfirm: () => void;
  confirmDisabled?: boolean | undefined;
  confirming?: boolean | undefined;
  confirmingLabel?: ReactNode | undefined;
  className?: string | undefined;
};

/** Generic confirm/destructive-confirm dialog. Copy and behavior are provided by callers. */
export const ConfirmDialog = ({
  open,
  onOpenChange,
  title,
  description,
  children,
  confirmLabel,
  cancelLabel,
  tone = "default",
  onConfirm,
  confirmDisabled,
  confirming,
  confirmingLabel,
  className,
}: ConfirmDialogProps) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent
      showCloseButton={false}
      // Only set role when destructive: a present role={undefined} would
      // overwrite Base UI's default role="dialog" during prop merge.
      {...(tone === "destructive" ? { role: "alertdialog" } : {})}
      className={cn("gap-5 p-5 sm:max-w-md", className)}
    >
      <DialogHeader className="gap-1.5">
        <DialogTitle className="text-sm font-semibold leading-5">
          {title}
        </DialogTitle>
        {description ? (
          <DialogDescription className="text-xs leading-5 text-text-2">
            {description}
          </DialogDescription>
        ) : null}
      </DialogHeader>
      {children}
      <DialogFooter className="gap-2 border-t border-border-1 pt-4">
        {cancelLabel !== undefined ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={confirming}
            onClick={() => onOpenChange(false)}
          >
            {cancelLabel}
          </Button>
        ) : null}
        <Button
          type="button"
          variant={tone === "destructive" ? "destructive" : "default"}
          size="sm"
          disabled={confirmDisabled || confirming}
          onClick={onConfirm}
        >
          {confirming ? <Spinner data-icon="inline-start" /> : null}
          {confirming && confirmingLabel !== undefined
            ? confirmingLabel
            : confirmLabel}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
);
