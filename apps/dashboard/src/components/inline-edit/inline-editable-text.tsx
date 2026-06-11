import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { Input } from "@runsheet/ui/components/ui/input";
import { Textarea } from "@runsheet/ui/components/ui/textarea";
import { cn } from "@runsheet/ui/lib/utils";
import type { HTMLAttributes, KeyboardEvent } from "react";
import { useId, useRef } from "react";
import {
  getInlineEditBlurAction,
  getInlineEditKeyAction,
  type InlineEditBlurBehavior,
  inlineTextValueEquals,
} from "@/lib/inline-edit";
import type { InlineValidator } from "./inline-edit-types";
import {
  InlineEditableField,
  InlineError,
  ReadValueButton,
  StaticValue,
} from "./inline-editable-shell";
import { useInlineEdit } from "./use-inline-edit";

/**
 * The committed value a text-like inline field persists. Defaults to a clearable
 * string (`null` clears); typed rows widen it to e.g. a number (coercion lives in
 * their validator). The on-screen control always edits a string `draft`
 * regardless of `TValue`; the normalized baseline used for the no-op comparison
 * is supplied separately via `storedValue` + `equals`.
 */
type InlineEditableTextProps<TValue = string | null> = {
  label: string;
  /** The raw string the input seeds with / reads as (`null`/empty ⇒ placeholder). */
  value: string | null;
  /**
   * Normalized stored value for the no-op comparison. Defaults to `value` (the
   * string), which is correct for the string/null case; typed rows pass the typed
   * stored value (e.g. a `number`) so an unchanged commit is a no-op even though
   * the input edits a string.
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
  /** Normalize a raw input string into the value to persist, or return an error key. */
  validate: InlineValidator<string, TValue>;
  /** Persists the committed value. */
  commit: (value: TValue) => Promise<unknown>;
  onCommitError?: ((error: unknown, errorKey: string) => void) | undefined;
};

/**
 * Click-to-edit single-line (or multiline) text value. Reads as plain text;
 * clicking focuses an input seeded with the stored value. Enter commits, blur
 * commits when changed + valid, Escape cancels. Unchanged commits skip the
 * mutation (`getInlineCommit` no-op).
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
  validate,
  commit,
  onCommitError,
}: InlineEditableTextProps<TValue>) => {
  const t = useTranslation();
  const controlId = useId();
  const errorId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const stored = value ?? "";
  // Baseline for no-op detection: the typed stored value when given, else the raw
  // string (the string/null case where draft and stored share a type).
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
    // Default (string|null) treats null and "" as equal so a cleared optional
    // value that was already empty is a no-op; typed rows pass an explicit
    // `equals`.
    equals:
      equals ??
      ((next, base) =>
        inlineTextValueEquals(next as string | null, base as string | null)),
    commit,
    onCommitError,
  });

  const readDisplay = display ?? stored;
  const editLabel = t("common.inlineEdit.editField", { field: label });
  // In a multiline field Enter inserts a newline; only blur/Escape settle it.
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
          ariaLabel={editLabel}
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
          aria-invalid={state.errorKey !== null}
          aria-describedby={state.errorKey !== null ? errorId : undefined}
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
          aria-invalid={state.errorKey !== null}
          aria-describedby={state.errorKey !== null ? errorId : undefined}
          disabled={pending || disabled}
          value={state.draft}
          onChange={(event) => change(event.currentTarget.value)}
          onBlur={onBlur}
          onKeyDown={onKeyDown}
        />
      )}
      {state.errorKey ? (
        <InlineError
          id={errorId}
          message={t(state.errorKey as TranslationKey)}
        />
      ) : null}
    </InlineEditableField>
  );
};
