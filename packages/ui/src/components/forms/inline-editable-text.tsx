import type { HTMLAttributes, KeyboardEvent } from "react";
import { useId, useRef } from "react";
import {
  getInlineEditBlurAction,
  getInlineEditKeyAction,
  type InlineEditBlurBehavior,
  inlineTextValueEquals,
} from "../../lib/inline-edit";
import { cn } from "../../lib/utils";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";
import type { InlineValidator } from "./inline-edit-types";
import {
  InlineEditableField,
  InlineError,
  ReadValueButton,
  StaticValue,
} from "./inline-edit-shell";
import { useInlineEdit } from "./use-inline-edit";

/**
 * The committed value a text-like inline field persists. Defaults to a clearable
 * string (`null` clears); typed rows widen it to e.g. a number (coercion lives in
 * their validator). The on-screen control always edits a string `draft`; the
 * normalized baseline for the no-op comparison is supplied via `storedValue` +
 * `equals`.
 */
type InlineEditableTextProps<TValue = string | null> = {
  label: string;
  /** The raw string the input seeds with / reads as (`null`/empty ⇒ placeholder). */
  value: string | null;
  /**
   * Normalized stored value for the no-op comparison. Defaults to `value` (the
   * string); typed rows pass the typed stored value (e.g. a `number`) so an
   * unchanged commit is a no-op even though the input edits a string.
   */
  storedValue?: TValue | undefined;
  /** Compares the committed `TValue` to `storedValue`; defaults to strict equality. */
  equals?: ((next: TValue, stored: TValue) => boolean) | undefined;
  /** Display string for the read state (defaults to the raw value). */
  display?: string | undefined;
  placeholder: string;
  required?: boolean | undefined;
  readOnly?: boolean | undefined;
  disabled?: boolean | undefined;
  /** HTML input type (text/tel/number/date/email/url). */
  type?: string | undefined;
  inputMode?: HTMLAttributes<HTMLInputElement>["inputMode"] | undefined;
  maxLength?: number | undefined;
  multiline?: boolean | undefined;
  className?: string | undefined;
  previewClassName?: string | undefined;
  inputClassName?: string | undefined;
  blurBehavior?: InlineEditBlurBehavior | undefined;
  /** Accessible label for the read trigger. Defaults to `Edit ${label}`. */
  editLabel?: string | undefined;
  /** Text beside the saving spinner. Defaults to "Saving". */
  savingLabel?: string | undefined;
  /** Inline error shown when `commit` rejects. Defaults to a generic message. */
  commitErrorMessage?: string | undefined;
  /** Maps a failed commit to a specific inline error message. */
  mapCommitError?: ((error: unknown) => string | undefined) | undefined;
  /** Normalize a raw input string into the value to persist, or return an error. */
  validate: InlineValidator<string, TValue>;
  /** Persists the committed value. */
  commit: (value: TValue) => Promise<unknown>;
  onCommitError?: ((error: unknown, message: string) => void) | undefined;
};

/**
 * Click-to-edit single-line (or multiline) text value. Reads as plain text;
 * clicking focuses an input seeded with the stored value. Enter commits, blur
 * commits when changed + valid, Escape cancels. Unchanged commits skip the
 * mutation. Copy-as-prop: labels and error messages are props, not i18n keys.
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
  disabled,
  type = "text",
  inputMode,
  maxLength,
  multiline,
  className,
  previewClassName,
  inputClassName,
  blurBehavior = "save",
  editLabel,
  savingLabel,
  commitErrorMessage = "Couldn't save. Please try again.",
  mapCommitError,
  validate,
  commit,
  onCommitError,
}: InlineEditableTextProps<TValue>) => {
  const controlId = useId();
  const errorId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const stored = value ?? "";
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
    toDraft: () => value ?? "",
    validate,
    equals:
      equals ??
      ((next, base) =>
        inlineTextValueEquals(next as string | null, base as string | null)),
    commit,
    commitErrorMessage,
    mapCommitError,
    onCommitError,
  });

  const readDisplay = display ?? stored;
  const triggerLabel = editLabel ?? `Edit ${label}`;
  const settle = (action: "save" | "cancel" | "none") => {
    if (action === "save") {
      requestRefocus();
      commitNow(state.draft);
    } else if (action === "cancel") {
      requestRefocus();
      cancel();
    }
  };

  const onKeyDown = (
    event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const action = getInlineEditKeyAction({
      key: event.key,
      multiline: multiline === true,
      ctrlKey: event.ctrlKey,
      metaKey: event.metaKey,
    });
    if (action !== "none") {
      event.preventDefault();
      settle(action);
    }
  };

  const onBlur = () => settle(getInlineEditBlurAction(blurBehavior));

  return (
    <InlineEditableField
      label={label}
      required={required}
      pending={pending}
      savingLabel={savingLabel}
      className={className}
    >
      {readOnly ? (
        <StaticValue
          display={readDisplay}
          placeholder={placeholder}
          multiline={multiline}
        />
      ) : state.mode === "read" ? (
        <ReadValueButton
          display={readDisplay}
          placeholder={placeholder}
          ariaLabel={triggerLabel}
          controlId={controlId}
          errorId={errorId}
          hasError={false}
          multiline={multiline}
          disabled={disabled}
          onActivate={beginEdit}
          buttonRef={triggerRef}
          className={previewClassName}
        />
      ) : multiline ? (
        <Textarea
          id={controlId}
          rows={3}
          autoFocus
          className={cn("-mx-2 w-full px-2 text-left text-xs", inputClassName)}
          aria-label={label}
          aria-invalid={state.error !== null}
          aria-describedby={state.error !== null ? errorId : undefined}
          disabled={pending || disabled}
          value={state.draft}
          onChange={(event) => change(event.currentTarget.value)}
          onBlur={onBlur}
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
          className={cn("-mx-2 w-full px-2 text-left", inputClassName)}
          aria-label={label}
          aria-invalid={state.error !== null}
          aria-describedby={state.error !== null ? errorId : undefined}
          disabled={pending || disabled}
          value={state.draft}
          onChange={(event) => change(event.currentTarget.value)}
          onBlur={onBlur}
          onKeyDown={onKeyDown}
        />
      )}
      {state.error ? <InlineError id={errorId} message={state.error} /> : null}
    </InlineEditableField>
  );
};
