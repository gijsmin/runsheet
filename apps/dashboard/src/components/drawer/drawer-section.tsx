import { useTranslation } from "@runsheet/i18n";
import { SeededAvatar } from "@runsheet/ui/components/data-display/seeded-avatar";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@runsheet/ui/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@runsheet/ui/components/ui/select";
import { cn } from "@runsheet/ui/lib/utils";
import type { ReactNode } from "react";

/** Section wrapper for drawer panels: optional title + action row, plus children. */
export const DrawerSection = ({
  title,
  action,
  children,
  className,
}: {
  title?: string | undefined;
  action?: ReactNode;
  children: ReactNode;
  className?: string | undefined;
}) => (
  <section className={cn("px-5 pt-4", className)}>
    {title || action ? (
      <div className="mb-2 flex min-h-6 items-center justify-between gap-3">
        {title ? (
          <h2 className="text-or font-semibold tracking-[0.08em] text-text-3 uppercase">
            {title}
          </h2>
        ) : (
          <span aria-hidden="true" />
        )}
        {action}
      </div>
    ) : null}
    {children}
  </section>
);

/** Two-column label/value grid used inside drawer sections. */
export const PropertyRows = ({
  rows,
}: {
  rows: readonly { label: string; value: ReactNode }[];
}) => (
  <div className="grid gap-3 text-xs">
    {rows.map((row) => (
      <div
        key={row.label}
        className="grid grid-cols-[140px_minmax(0,1fr)] gap-3"
      >
        <span className="text-text-3">{row.label}</span>
        <span className="min-w-0 text-foreground">{row.value}</span>
      </div>
    ))}
  </div>
);

/** Compact select trigger used inline in drawer rows/cards. */
export const CompactSelect = ({
  ariaLabel,
  value,
  valueLabel,
  options,
  disabled,
  className,
  contentClassName,
  contentAlignItemWithTrigger,
  onValueChange,
}: {
  ariaLabel: string;
  value: string;
  valueLabel: string;
  options: readonly { id: string; name: string }[];
  disabled?: boolean | undefined;
  className?: string | undefined;
  contentClassName?: string | undefined;
  contentAlignItemWithTrigger?: boolean | undefined;
  onValueChange: (value: string) => void;
}) => (
  <div className={cn("min-w-0", className)}>
    <Select
      value={value}
      disabled={disabled}
      onValueChange={(nextValue) => {
        if (nextValue !== null) onValueChange(nextValue);
      }}
    >
      <SelectTrigger
        aria-label={ariaLabel}
        size="sm"
        className={cn(
          "h-8 min-w-0 justify-between rounded-md border-border bg-background px-3 text-xs shadow-none",
          className,
        )}
      >
        <span className="min-w-0 truncate">{valueLabel}</span>
      </SelectTrigger>
      <SelectContent
        align="start"
        alignItemWithTrigger={contentAlignItemWithTrigger}
        className={contentClassName}
      >
        {options.map((option) => (
          <SelectItem key={option.id} value={option.id}>
            {option.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  </div>
);

/** Danger-zone footer block: description + destructive action button + optional error/children. */
export const DangerZone = ({
  description,
  button,
  error,
  children,
}: {
  description: ReactNode;
  button: ReactNode;
  error?: string | null | undefined;
  children?: ReactNode;
}) => (
  <section className="mx-5 mt-6 border-border-1 border-t pt-3">
    <div className="flex items-start justify-between gap-4">
      <p className="max-w-[21rem] text-xxs leading-4 text-text-3">
        {description}
      </p>
      {button}
    </div>
    {error ? <p className="mt-2 text-sm text-destructive">{error}</p> : null}
    {children}
  </section>
);

/**
 * Destructive-confirmation dialog content with an entity card (avatar +
 * name + email) and cancel/confirm footer. Used inside an outer `<Dialog>`.
 */
export const DestructiveConfirmationDialogContent = ({
  title,
  description,
  entity,
  confirmLabel,
  confirmDisabled,
  onConfirm,
}: {
  title: string;
  description: ReactNode;
  entity: {
    name: string;
    email: string;
    seed: string;
    imageUrl?: string | null | undefined;
  };
  confirmLabel: string;
  confirmDisabled?: boolean | undefined;
  onConfirm: () => void;
}) => {
  const t = useTranslation();

  return (
    <DialogContent
      showCloseButton={false}
      className="gap-0 overflow-hidden rounded-[11px] p-0 shadow-xl sm:max-w-[420px]"
    >
      <DialogHeader className="px-[18px] pt-4 pb-2">
        <DialogTitle className="text-sm leading-5 font-semibold">
          {title}
        </DialogTitle>
      </DialogHeader>
      <DialogDescription className="px-[18px] pb-3.5 text-xs leading-[1.55] text-text-2">
        <span>{description}</span>
        <span className="mt-2.5 flex items-center gap-2.5 rounded-[7px] border border-border-1 bg-surface-2 px-[11px] py-[9px]">
          <SeededAvatar
            name={entity.name}
            seed={entity.seed}
            imageUrl={entity.imageUrl}
            size="sm"
            className="size-7 text-or"
          />
          <span className="min-w-0">
            <span className="block truncate text-xs leading-[1.2] font-medium text-foreground">
              {entity.name}
            </span>
            <span className="block truncate text-or leading-4 text-text-3">
              {entity.email}
            </span>
          </span>
        </span>
      </DialogDescription>
      <DialogFooter className="border-border-1 border-t bg-surface-2 px-3.5 py-2.5 sm:flex-row sm:justify-end">
        <DialogClose
          render={
            <Button
              type="button"
              variant="outline"
              className="h-8 px-3 text-xs"
            />
          }
        >
          {t("common.cancel")}
        </DialogClose>
        <Button
          type="button"
          variant="destructive"
          className="h-8 bg-destructive px-3 text-xs text-white hover:bg-destructive/90"
          disabled={confirmDisabled}
          onClick={onConfirm}
        >
          {confirmLabel}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
};
