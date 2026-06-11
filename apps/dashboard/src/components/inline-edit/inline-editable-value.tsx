import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { Input } from "@runsheet/ui/components/ui/input";
import { Textarea } from "@runsheet/ui/components/ui/textarea";
import { cn } from "@runsheet/ui/lib/utils";
import type { HTMLAttributes, KeyboardEvent, ReactNode } from "react";
import { useId, useRef } from "react";
import {
  getInlineEditBlurAction,
  getInlineEditKeyAction,
  type InlineEditBlurBehavior,
  inlineTextValueEquals,
} from "@/lib/inline-edit";
import type { InlineValidator } from "./inline-edit-types";
import { InlineEditTrigger } from "./inline-edit-trigger";
import { InlineError } from "./inline-editable-shell";
import { useInlineEdit } from "./use-inline-edit";

export type InlineEditableValueProps<TValue = string | null> = {
  /** Raw text used to seed the edit control; `null`/empty renders the placeholder. */
  value: string | null;
  /** Normalized stored value for no-op comparison. Defaults to `value`. */
  storedValue?: TValue | undefined;
  equals?: ((next: TValue, stored: TValue) => boolean) | undefined;
  display?: ReactNode | undefined;
  placeholder: ReactNode;
  ariaLabel: string;
  readOnly?: boolean | undefined;
  disabled?: boolean | undefined;
  type?: string | undefined;
  inputMode?: HTMLAttributes<HTMLInputElement>["inputMode"] | undefined;
  maxLength?: number | undefined;
  multiline?: boolean | undefined;
  blurBehavior?: InlineEditBlurBehavior | undefined;
  className?: string | undefined;
  previewClassName?: string | undefined;
  inputClassName?: string | undefined;
  errorClassName?: string | undefined;
  pendingLabel?: ReactNode | undefined;
  validate: InlineValidator<string, TValue>;
  commit: (value: TValue) => Promise<unknown>;
  onCommitError?: ((error: unknown, errorKey: string) => void) | undefined;
};

/**
 * Compact inline-edit primitive for titles and property values. It owns only the
 * read/edit lifecycle; callers provide layout, labels, validation, and saving.
 */
export const InlineEditableValue = <TValue = string | null>({
  value,
  storedValue,
  equals,
  display,
  placeholder,
  ariaLabel,
  readOnly,
  disabled,
  type = "text",
  inputMode,
  maxLength,
  multiline,
  blurBehavior = "save",
  className,
  previewClassName,
  inputClassName,
  errorClassName,
  pendingLabel,
  validate,
  commit,
  onCommitError,
}: InlineEditableValueProps<TValue>) => {
  const t = useTranslation();
  const controlId = useId();
  const errorId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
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
    onCommitError,
  });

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
  const readContent = value ? (display ?? value) : placeholder;

  if (readOnly) {
    return (
      <span
        className={cn(
          value ? "text-inherit" : "text-text-3",
          className,
          previewClassName,
        )}
      >
        {readContent}
      </span>
    );
  }

  return (
    <span className={cn("flex min-w-0 flex-col items-start", className)}>
      {state.mode === "read" ? (
        <InlineEditTrigger
          ref={triggerRef}
          ariaLabel={ariaLabel}
          disabled={disabled}
          onClick={beginEdit}
          className={cn(!value && "text-text-3", previewClassName)}
        >
          {readContent}
        </InlineEditTrigger>
      ) : multiline ? (
        <Textarea
          id={controlId}
          rows={3}
          autoFocus
          aria-label={ariaLabel}
          aria-invalid={state.errorKey !== null}
          aria-describedby={state.errorKey !== null ? errorId : undefined}
          disabled={pending || disabled}
          value={state.draft}
          className={inputClassName}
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
          aria-label={ariaLabel}
          aria-invalid={state.errorKey !== null}
          aria-describedby={state.errorKey !== null ? errorId : undefined}
          disabled={pending || disabled}
          value={state.draft}
          className={inputClassName}
          onChange={(event) => change(event.currentTarget.value)}
          onBlur={onBlur}
          onKeyDown={onKeyDown}
        />
      )}
      {state.errorKey ? (
        <InlineError
          id={errorId}
          message={t(state.errorKey as TranslationKey)}
          className={errorClassName}
        />
      ) : null}
      {pending && pendingLabel ? (
        <span role="status" className="mt-1 text-text-3 text-xxs">
          {pendingLabel}
        </span>
      ) : null}
    </span>
  );
};
