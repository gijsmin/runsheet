import { useTranslation } from "@runsheet/i18n";
import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { cn } from "@runsheet/ui/lib/utils";
import { PencilIcon } from "lucide-react";
import type { ReactNode, RefObject } from "react";
import { getInlineReadDisplay } from "@/lib/inline-edit-display";

type InlineEditableFieldProps = {
  /** Sentence-case row label (e.g. "Phone", "License plate"). */
  label: string;
  required?: boolean | undefined;
  /** Shows the inline "Saving…" hint to the right of the label while persisting. */
  pending?: boolean | undefined;
  className?: string | undefined;
  children: ReactNode;
};

/**
 * One cell of a detail DETAILS grid: an uppercase label stacked above the value,
 * no leading icon and no row divider. The label and value text sit flush with the
 * section's left edge (e.g. the `DETAILS` heading); the value's read/edit box
 * carries its rounded fill on a NEGATIVE horizontal margin (`-mx-2`) so the
 * hover/edit affordance bleeds outward without indenting the text. The value swap
 * (read ⇄ input) is owned by the typed inline components below, which compose
 * this via `children`. Shared across detail surfaces (attendees, partners, …).
 */
export const InlineEditableField = ({
  label,
  required,
  pending,
  className,
  children,
}: InlineEditableFieldProps) => (
  <div
    className={cn("group/quick-field flex min-w-0 flex-col py-1", className)}
  >
    <div className="flex min-h-4 min-w-0 items-center gap-2">
      <span className="font-medium text-xxs text-text-3 uppercase leading-4 tracking-wide">
        {label}
        {required ? (
          <span className="ml-0.5 text-destructive" aria-hidden="true">
            *
          </span>
        ) : null}
      </span>
      {pending ? <PendingHint /> : null}
    </div>
    <span className="flex min-w-0 flex-col items-start text-left">
      {children}
    </span>
  </div>
);

type ReadValueButtonProps = {
  display: string;
  placeholder: string;
  ariaLabel: string;
  controlId: string;
  errorId: string;
  hasError: boolean;
  multiline?: boolean | undefined;
  disabled?: boolean | undefined;
  className?: string | undefined;
  onActivate: () => void;
  buttonRef?: RefObject<HTMLButtonElement | null> | undefined;
};

/**
 * Shared base classes for the read affordance. The box bleeds outward with
 * `-mx-2` and pulls its text back with `px-2`, so the rounded hover/edit fill
 * extends past the column while the value text stays flush with the label (and
 * the section heading). The matching geometry on the edit control keeps the text
 * from shifting when read swaps to the input. At rest it reads as plain text
 * (border transparent, no fill); hovering fills with `bg-hover` and reveals the
 * pencil edit hint.
 */
const READ_VALUE_CLASS =
  "group/inline -mx-2 flex w-full min-w-0 justify-start gap-1.5 rounded-md border border-transparent px-2 text-left text-xs leading-5 outline-none transition-colors hover:bg-hover hover:text-foreground focus-visible:ring-2 focus-visible:ring-brand-soft";

/**
 * Per-variant sizing that keeps the read box identical to its edit control:
 * single-line matches the `h-8` input/select (centered); multiline matches the
 * textarea's top inset (`py-2` + the transparent border = its 9px) and grows
 * downward so the first line stays put.
 */
const readValueSizing = (multiline: boolean): string =>
  multiline ? "min-h-8 items-start py-2" : "h-8 items-center";

/** The pencil edit hint revealed on hover/focus of an editable read value. */
const ReadValuePencil = () => (
  <PencilIcon
    className="size-3 shrink-0 text-text-3 opacity-0 transition-opacity group-hover/inline:opacity-100 group-focus-visible/inline:opacity-100 group-hover/quick-field:opacity-100"
    aria-hidden="true"
  />
);

/**
 * The at-rest read affordance: a borderless button that looks like a plain value
 * and enters edit on click/Enter (a11y — keyboard reachable, focus returns here
 * after save/cancel). An empty value renders the muted placeholder. Hovering
 * fills the value with `bg-hover` and reveals the pencil edit hint.
 */
export const ReadValueButton = ({
  display,
  placeholder,
  ariaLabel,
  controlId,
  errorId,
  hasError,
  multiline = false,
  disabled = false,
  className,
  onActivate,
  buttonRef,
}: ReadValueButtonProps) => {
  const readDisplay = getInlineReadDisplay({ display, placeholder });
  return (
    <button
      ref={buttonRef}
      type="button"
      id={controlId}
      aria-label={ariaLabel}
      aria-describedby={hasError ? errorId : undefined}
      disabled={disabled}
      onClick={onActivate}
      className={cn(
        READ_VALUE_CLASS,
        readValueSizing(multiline),
        readDisplay.isPlaceholder ? "text-text-3" : "text-text-1",
        "disabled:pointer-events-none disabled:opacity-60",
        className,
      )}
    >
      <span className="min-w-0 break-words">{readDisplay.text}</span>
      <ReadValuePencil />
    </button>
  );
};

/** Static read-only value (no edit affordance) for the permission/archived case. */
export const StaticValue = ({
  display,
  placeholder,
  multiline = false,
}: {
  display: string;
  placeholder: string;
  multiline?: boolean | undefined;
}) => {
  const readDisplay = getInlineReadDisplay({ display, placeholder });
  return (
    <p
      className={cn(
        "-mx-2 flex w-full min-w-0 break-words border border-transparent px-2 text-left text-xs leading-5",
        readValueSizing(multiline),
        readDisplay.isPlaceholder ? "text-text-3" : "text-text-1",
      )}
    >
      {/* Read-only: an empty optional field shows "—", not its input placeholder. */}
      {readDisplay.isPlaceholder ? "—" : readDisplay.text}
    </p>
  );
};

/** Inline error message, associated with the control via `aria-describedby`. */
export const InlineError = ({
  id,
  message,
  className,
}: {
  id: string;
  message: string;
  className?: string | undefined;
}) => (
  <p
    id={id}
    role="alert"
    className={cn("text-left text-destructive text-xs", className)}
  >
    {message}
  </p>
);

/** Subtle per-field saving indicator (no global footer save bar). */
const PendingHint = () => {
  const t = useTranslation();
  return (
    <span
      role="status"
      aria-live="polite"
      className="flex items-center gap-1.5 text-text-3 text-xxs"
    >
      <Spinner className="size-3" aria-hidden="true" />
      {t("common.inlineEdit.saving")}
    </span>
  );
};
