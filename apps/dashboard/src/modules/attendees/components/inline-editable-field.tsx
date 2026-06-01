import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { Input } from "@runsheet/ui/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@runsheet/ui/components/ui/select";
import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { Textarea } from "@runsheet/ui/components/ui/textarea";
import { cn } from "@runsheet/ui/lib/utils";
import { PencilIcon } from "lucide-react";
import {
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useId,
  useReducer,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";
import { coerceAppError, getSafeAppErrorMessageKey } from "@/lib/app-error";
import {
  getInlineCommit,
  initialInlineEditState,
  inlineEditReducer,
  inlineTextValueEquals,
} from "@/modules/attendees/lib/inline-edit";

/** Validator shape every inline field supplies: normalize a draft or return an error key. */
export type InlineValidator<TDraft, TValue> = (
  draft: TDraft,
) => { ok: true; value: TValue } | { ok: false; errorKey: string };

type UseInlineEditArgs<TDraft, TValue> = {
  /** The stored value (read display + the no-op comparison baseline). */
  value: TValue;
  /** Seeds the draft when edit begins (e.g. the stored value as an input string). */
  toDraft: (value: TValue) => TDraft;
  validate: InlineValidator<TDraft, TValue>;
  equals: (next: TValue, stored: TValue) => boolean;
  /** Persists a committed value; rejects on failure (mapped to an inline error + toast). */
  commit: (value: TValue) => Promise<unknown>;
  /** Read trigger refocused after a keyboard (Enter/Escape) exit — never on blur. */
  triggerRef?: RefObject<HTMLElement | null> | undefined;
};

/**
 * Hook owning one inline field's read↔edit lifecycle on top of the pure
 * `inlineEditReducer` + `getInlineCommit`. Enter/blur commit; a no-op skips the
 * mutation, an invalid draft stays in edit with an inline error, a valid change
 * persists with a per-field pending state. A failed save stays in edit and shows
 * the mapped app-error key (also raised as a toast by the caller's `commit`).
 */
export const useInlineEdit = <TDraft, TValue>({
  value,
  toDraft,
  validate,
  equals,
  commit,
  triggerRef,
}: UseInlineEditArgs<TDraft, TValue>) => {
  const t = useTranslation();
  const [state, dispatch] = useReducer(
    inlineEditReducer<TDraft>,
    toDraft(value),
    initialInlineEditState,
  );
  const [pending, setPending] = useState(false);
  // Latest stored value so a blur firing after a refetch compares against fresh data.
  const valueRef = useRef(value);
  valueRef.current = value;

  // Set on a keyboard exit (Enter/Escape) so focus returns to the read trigger;
  // left false on blur, where focus is intentionally moving elsewhere.
  const refocusRef = useRef(false);
  const requestRefocus = useCallback(() => {
    refocusRef.current = true;
  }, []);

  const beginEdit = useCallback(() => {
    refocusRef.current = false;
    dispatch({ type: "start", value: toDraft(valueRef.current) });
  }, [toDraft]);

  const cancel = useCallback(() => {
    dispatch({ type: "cancel", value: toDraft(valueRef.current) });
  }, [toDraft]);

  const change = useCallback((draft: TDraft) => {
    dispatch({ type: "change", value: draft });
  }, []);

  const commitNow = useCallback(
    (draft: TDraft) => {
      const decision = getInlineCommit({
        draft,
        stored: valueRef.current,
        validate,
        equals,
      });
      if (decision.kind === "noop") {
        cancel();
        return;
      }
      if (decision.kind === "invalid") {
        dispatch({ type: "change", value: draft });
        dispatch({ type: "setError", errorKey: decision.errorKey });
        return;
      }
      setPending(true);
      void commit(decision.value)
        .then(() => {
          dispatch({ type: "cancel", value: toDraft(valueRef.current) });
        })
        .catch((error) => {
          // Stay in edit; surface the mapped error inline AND as a toast.
          const appError = coerceAppError(error);
          const key = getSafeAppErrorMessageKey(appError);
          toast.error(t(key));
          dispatch({ type: "setError", errorKey: key });
        })
        .finally(() => setPending(false));
    },
    [cancel, commit, equals, t, toDraft, validate],
  );

  // Return focus to the read trigger after a keyboard-driven exit so keyboard
  // users land back on the value they just edited (a11y); a blur leaves it alone.
  useEffect(() => {
    if (state.mode === "read" && refocusRef.current) {
      refocusRef.current = false;
      triggerRef?.current?.focus();
    }
  }, [state.mode, triggerRef]);

  return {
    state,
    beginEdit,
    cancel,
    change,
    commitNow,
    pending,
    requestRefocus,
  } as const;
};

type InlineEditableFieldProps = {
  /** Sentence-case row label (e.g. "Phone", "License plate"). */
  label: string;
  required?: boolean | undefined;
  className?: string | undefined;
  children: ReactNode;
};

/**
 * One cell of the Overview DETAILS grid (design `screens/detail` `.qf`): an
 * uppercase label stacked above the value, no leading icon and no row divider.
 * The value reads as plain text at rest and only swaps to an input on
 * interaction — the swap (and the hover fill + pencil affordance) is owned by
 * the typed inline components below, which compose this via `children`.
 */
export const InlineEditableField = ({
  label,
  required,
  className,
  children,
}: InlineEditableFieldProps) => (
  <div
    className={cn("group/quick-field flex min-w-0 flex-col py-1", className)}
  >
    <span className="px-2 font-medium text-[10.5px] text-text-3 uppercase leading-4 tracking-[0.03em]">
      {label}
      {required ? (
        <span className="ml-0.5 text-destructive" aria-hidden="true">
          *
        </span>
      ) : null}
    </span>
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
  onActivate: () => void;
  buttonRef?: RefObject<HTMLButtonElement | null> | undefined;
};

/**
 * Shared base classes for the read affordance: an end-aligned value that fills
 * with a subtle rounded `bg-hover` background and reveals a pencil on hover/focus
 * (QuickFields redesign). At rest it reads as plain text — no border, no fill.
 */
const READ_VALUE_CLASS =
  "group/inline flex w-full min-w-0 items-center justify-start gap-1.5 rounded-md px-2 py-1 text-left text-xs leading-5 outline-none transition-colors hover:bg-hover hover:text-foreground focus-visible:ring-2 focus-visible:ring-brand-soft";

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
const ReadValueButton = ({
  display,
  placeholder,
  ariaLabel,
  controlId,
  errorId,
  hasError,
  onActivate,
  buttonRef,
}: ReadValueButtonProps) => {
  const empty = display.trim().length === 0;
  return (
    <button
      ref={buttonRef}
      type="button"
      id={controlId}
      aria-label={ariaLabel}
      aria-describedby={hasError ? errorId : undefined}
      onClick={onActivate}
      className={cn(READ_VALUE_CLASS, empty ? "text-text-3" : "text-text-1")}
    >
      <span className="min-w-0 break-words">
        {empty ? placeholder : display}
      </span>
      <ReadValuePencil />
    </button>
  );
};

/** Static read-only value (no edit affordance) for the permission/archived case. */
const StaticValue = ({
  display,
  placeholder,
}: {
  display: string;
  placeholder: string;
}) => {
  const empty = display.trim().length === 0;
  return (
    <p
      className={cn(
        "min-w-0 break-words px-2 py-1 text-left text-xs leading-5",
        empty ? "text-text-3" : "text-text-1",
      )}
    >
      {empty ? placeholder : display}
    </p>
  );
};

/** Inline error message, associated with the control via `aria-describedby`. */
const InlineError = ({ id, message }: { id: string; message: string }) => (
  <p id={id} role="alert" className="text-left text-destructive text-xs">
    {message}
  </p>
);

/**
 * The committed value a text-like inline field persists. Defaults to a clearable
 * string (`null` clears); custom-field rows widen it to `FieldValue` (number/date
 * coercion lives in their validator). The on-screen control always edits a string
 * `draft` regardless of `TValue`; the normalized baseline used for the no-op
 * comparison is supplied separately via `storedValue` + `equals`.
 */
type InlineEditableTextProps<TValue = string | null> = {
  label: string;
  /** The raw string the input seeds with / reads as (`null`/empty ⇒ placeholder). */
  value: string | null;
  /**
   * Normalized stored value for the no-op comparison. Defaults to `value` (the
   * string), which is correct for the string/null name+email case; custom-field
   * rows pass the typed stored value (e.g. a `number`) so an unchanged commit is a
   * no-op even though the input edits a string.
   */
  storedValue?: TValue | undefined;
  /** Compares the committed `TValue` to `storedValue`; defaults to strict equality. */
  equals?: ((next: TValue, stored: TValue) => boolean) | undefined;
  /** Display string for the read state (defaults to the raw value). */
  display?: string | undefined;
  placeholder: string;
  required?: boolean | undefined;
  readOnly?: boolean | undefined;
  /** HTML input type (text/tel/number/date); email uses `InlineEditableEmail`. */
  type?: string | undefined;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"] | undefined;
  maxLength?: number | undefined;
  multiline?: boolean | undefined;
  className?: string | undefined;
  /** Normalize a raw input string into the value to persist, or return an error key. */
  validate: InlineValidator<string, TValue>;
  /** Persists the committed value. */
  commit: (value: TValue) => Promise<unknown>;
};

/**
 * Click-to-edit single-line (or multiline) text value. Reads as plain text;
 * clicking focuses an input seeded with the stored value. Enter commits, blur
 * commits when changed + valid, Escape cancels. Unchanged commits skip the
 * mutation (`getInlineCommit` no-op). Used for name + text/long_text/phone/
 * number/date custom fields.
 */
export const InlineEditableText = <TValue = string | null>({
  label,
  value,
  storedValue,
  equals,
  display,
  placeholder,
  required,
  readOnly,
  type = "text",
  inputMode,
  maxLength,
  multiline,
  className,
  validate,
  commit,
}: InlineEditableTextProps<TValue>) => {
  const t = useTranslation();
  const controlId = useId();
  const errorId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const stored = value ?? "";
  // Baseline for no-op detection: the typed stored value when given, else the raw
  // string (the string/null name+email case where draft and stored share a type).
  const baseline = (storedValue ?? value ?? "") as TValue;
  const {
    state,
    beginEdit,
    cancel,
    change,
    commitNow,
    pending,
    requestRefocus,
  } = useInlineEdit<string, TValue>({
    value: baseline,
    triggerRef,
    // Re-seed the input from the latest raw string, not the typed baseline.
    toDraft: () => value ?? "",
    validate,
    // Default (name/email string|null) treats null and "" as equal so a cleared
    // optional value that was already empty is a no-op; custom-field rows pass an
    // explicit `equals` (e.g. `customFieldValueEquals`).
    equals:
      equals ??
      ((next, base) =>
        inlineTextValueEquals(next as string | null, base as string | null)),
    commit,
  });

  const readDisplay = display ?? stored;
  const editLabel = t("attendees.overview.editFieldAria", { field: label });
  // In a multiline field Enter inserts a newline; only blur/Escape settle it.
  const onKeyDown = (
    event: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    if (event.key === "Enter" && !multiline) {
      event.preventDefault();
      requestRefocus();
      commitNow(state.draft);
    } else if (event.key === "Escape") {
      event.preventDefault();
      requestRefocus();
      cancel();
    }
  };

  return (
    <InlineEditableField
      label={label}
      required={required}
      className={className}
    >
      {readOnly ? (
        <StaticValue display={readDisplay} placeholder={placeholder} />
      ) : state.mode === "read" ? (
        <ReadValueButton
          display={readDisplay}
          placeholder={placeholder}
          ariaLabel={editLabel}
          controlId={controlId}
          errorId={errorId}
          hasError={false}
          onActivate={beginEdit}
          buttonRef={triggerRef}
        />
      ) : multiline ? (
        <Textarea
          id={controlId}
          rows={3}
          autoFocus
          className="w-full text-left"
          aria-label={label}
          aria-invalid={state.errorKey !== null}
          aria-describedby={state.errorKey !== null ? errorId : undefined}
          disabled={pending}
          value={state.draft}
          onChange={(event) => change(event.currentTarget.value)}
          onBlur={() => commitNow(state.draft)}
          onKeyDown={onKeyDown}
        />
      ) : (
        <Input
          id={controlId}
          size="sm"
          autoFocus
          type={type}
          inputMode={inputMode}
          maxLength={maxLength}
          className="w-full text-left"
          aria-label={label}
          aria-invalid={state.errorKey !== null}
          aria-describedby={state.errorKey !== null ? errorId : undefined}
          disabled={pending}
          value={state.draft}
          onChange={(event) => change(event.currentTarget.value)}
          onBlur={() => commitNow(state.draft)}
          onKeyDown={onKeyDown}
        />
      )}
      {pending ? <PendingHint /> : null}
      {state.errorKey ? (
        <InlineError
          id={errorId}
          message={t(state.errorKey as TranslationKey)}
        />
      ) : null}
    </InlineEditableField>
  );
};

/**
 * Click-to-edit email value. Optional: clearing it persists `null`
 * (`updateAttendee({ email: null })`). Otherwise identical to `InlineEditableText`
 * with email validation + an `email` input type.
 */
export const InlineEditableEmail = (
  props: Omit<InlineEditableTextProps, "type" | "value" | "commit"> & {
    value: string | null;
    commit: (value: string | null) => Promise<unknown>;
  },
) => <InlineEditableText {...props} type="email" />;

type InlineSelectOption = { value: string; label: string };

type InlineEditableSelectProps = {
  label: string;
  value: string | null;
  placeholder: string;
  required?: boolean | undefined;
  readOnly?: boolean | undefined;
  options: readonly InlineSelectOption[];
  /** Sentinel item shown for optional fields to clear the selection. */
  clearLabel?: string | undefined;
  className?: string | undefined;
  validate: InlineValidator<string | null, string | null>;
  commit: (value: string | null) => Promise<unknown>;
};

const SELECT_CLEAR = "__inline_clear__";

/**
 * Click-to-edit single-select value. Reads as the selected option's label;
 * clicking opens the select. Selection commits immediately (no blur step) and an
 * unchanged pick is a no-op. Optional fields get a clear sentinel. Used for the
 * guestlist change affordance and `select` custom fields.
 */
export const InlineEditableSelect = ({
  label,
  value,
  placeholder,
  required,
  readOnly,
  options,
  clearLabel,
  className,
  validate,
  commit,
}: InlineEditableSelectProps) => {
  const t = useTranslation();
  const controlId = useId();
  const errorId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const { state, beginEdit, cancel, commitNow, pending, requestRefocus } =
    useInlineEdit<string | null, string | null>({
      value,
      triggerRef,
      toDraft: (current) => current,
      validate,
      equals: (next, base) => next === base,
      commit,
    });

  const selectedLabel =
    options.find((option) => option.value === value)?.label ?? "";
  const editLabel = t("attendees.overview.editFieldAria", { field: label });

  return (
    <InlineEditableField
      label={label}
      required={required}
      className={className}
    >
      {readOnly ? (
        <StaticValue display={selectedLabel} placeholder={placeholder} />
      ) : state.mode === "read" ? (
        <ReadValueButton
          display={selectedLabel}
          placeholder={placeholder}
          ariaLabel={editLabel}
          controlId={controlId}
          errorId={errorId}
          hasError={state.errorKey !== null}
          onActivate={beginEdit}
          buttonRef={triggerRef}
        />
      ) : (
        <Select
          open
          value={value ?? SELECT_CLEAR}
          disabled={pending}
          onOpenChange={(open) => {
            // Closing (Escape / click-away) returns to read and refocuses the value.
            if (!open) {
              requestRefocus();
              cancel();
            }
          }}
          onValueChange={(next) => {
            if (next === null) return;
            requestRefocus();
            commitNow(next === SELECT_CLEAR ? null : next);
          }}
        >
          <SelectTrigger
            id={controlId}
            size="sm"
            aria-label={label}
            aria-invalid={state.errorKey !== null}
            className="w-full"
          >
            <SelectValue>
              {selectedLabel || (
                <span className="text-muted-foreground">{placeholder}</span>
              )}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {required ? null : (
              <SelectItem value={SELECT_CLEAR}>
                {clearLabel ?? t("attendees.fields.optional")}
              </SelectItem>
            )}
            {options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      {pending ? <PendingHint /> : null}
      {state.errorKey ? (
        <InlineError
          id={errorId}
          message={t(state.errorKey as TranslationKey)}
        />
      ) : null}
    </InlineEditableField>
  );
};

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
      {t("attendees.overview.saving")}
    </span>
  );
};

export type { InlineSelectOption };
