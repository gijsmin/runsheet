import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { Input } from "@runsheet/ui/components/ui/input";
import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { Textarea } from "@runsheet/ui/components/ui/textarea";
import { cn } from "@runsheet/ui/lib/utils";
import type {
  CSSProperties,
  InputHTMLAttributes,
  KeyboardEvent,
  ReactNode,
} from "react";
import { useId, useRef, useState } from "react";
import {
  getInlineEditBlurAction,
  getInlineEditKeyAction,
  type InlineEditBlurBehavior,
  inlineTextValueEquals,
} from "@/lib/inline-edit";
import { InlineEditTrigger } from "./inline-edit-trigger";
import type { InlineValidator } from "./inline-edit-types";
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
  inputMode?: InputHTMLAttributes<HTMLInputElement>["inputMode"] | undefined;
  autoComplete?:
    | InputHTMLAttributes<HTMLInputElement>["autoComplete"]
    | undefined;
  maxLength?: number | undefined;
  multiline?: boolean | undefined;
  blurBehavior?: InlineEditBlurBehavior | undefined;
  className?: string | undefined;
  previewClassName?: string | undefined;
  inputClassName?: string | undefined;
  editControlClassName?: string | undefined;
  errorClassName?: string | undefined;
  /**
   * Use the read preview's layout footprint for the edit control. Useful for
   * title/header edits where surrounding badges should not move when editing.
   */
  matchPreviewWidth?: boolean | undefined;
  /** Minimum visual width shared by the read preview and edit control. */
  minWidth?: CSSProperties["minWidth"] | undefined;
  /** Defaults to truncating read text; header values can opt out and wrap. */
  previewTruncate?: boolean | undefined;
  /** Defaults to returning keyboard users to the read trigger after Enter/Escape. */
  refocusOnKeyboardExit?: boolean | undefined;
  pendingLabel?: ReactNode | undefined;
  validate: InlineValidator<string, TValue>;
  commit: (value: TValue) => Promise<unknown>;
  onCommitError?: ((error: unknown, errorKey: string) => void) | undefined;
};

type PreviewMetrics = {
  layoutWidth: number;
  visualWidth: number;
};

const measuredPreviewMetrics = (element: HTMLElement): PreviewMetrics => {
  const rect = element.getBoundingClientRect();
  const style = window.getComputedStyle(element);
  const marginLeft = Number.parseFloat(style.marginLeft) || 0;
  const marginRight = Number.parseFloat(style.marginRight) || 0;
  const layoutWidth = Math.max(1, rect.width + marginLeft + marginRight);
  return {
    layoutWidth,
    visualWidth: layoutWidth,
  };
};

const InlineSavingSpinner = ({
  label,
  multiline,
}: {
  label: string;
  multiline: boolean;
}) => (
  <Spinner
    aria-label={label}
    className={cn(
      "pointer-events-none absolute right-2 size-3.5 text-text-3",
      multiline ? "top-2.5" : "top-1/2 -translate-y-1/2",
    )}
  />
);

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
  autoComplete,
  maxLength,
  multiline,
  blurBehavior = "save",
  className,
  previewClassName,
  inputClassName,
  editControlClassName,
  errorClassName,
  matchPreviewWidth = false,
  minWidth,
  previewTruncate = true,
  refocusOnKeyboardExit = true,
  pendingLabel,
  validate,
  commit,
  onCommitError,
}: InlineEditableValueProps<TValue>) => {
  const t = useTranslation();
  const controlId = useId();
  const errorId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [previewMetrics, setPreviewMetrics] = useState<PreviewMetrics | null>(
    null,
  );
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
      if (refocusOnKeyboardExit) requestRefocus();
      commitNow(state.draft);
    } else if (action === "cancel") {
      if (refocusOnKeyboardExit) requestRefocus();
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
  const beginMeasuredEdit = () => {
    if (matchPreviewWidth && triggerRef.current) {
      setPreviewMetrics(measuredPreviewMetrics(triggerRef.current));
    }
    beginEdit();
  };
  const editControlStyle: CSSProperties | undefined =
    matchPreviewWidth && previewMetrics !== null
      ? { minWidth, width: `${previewMetrics.layoutWidth}px` }
      : minWidth
        ? { minWidth }
        : undefined;
  const editInputStyle: CSSProperties | undefined =
    matchPreviewWidth && previewMetrics !== null
      ? { minWidth, width: `${previewMetrics.visualWidth}px` }
      : minWidth
        ? { minWidth }
        : undefined;
  const previewStyle: CSSProperties | undefined = minWidth
    ? { minWidth }
    : undefined;
  const pendingAriaLabel =
    typeof pendingLabel === "string"
      ? pendingLabel
      : t("common.inlineEdit.saving");
  const editControlClass = cn(
    "relative flex min-w-0",
    matchPreviewWidth ? "inline-flex max-w-full" : "w-full",
    editControlClassName,
  );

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
          onClick={beginMeasuredEdit}
          className={cn(!value && "text-text-3", previewClassName)}
          style={previewStyle}
          truncate={previewTruncate}
        >
          {readContent}
        </InlineEditTrigger>
      ) : multiline ? (
        <span className={editControlClass} style={editControlStyle}>
          <Textarea
            id={controlId}
            rows={3}
            autoFocus
            aria-label={ariaLabel}
            aria-invalid={state.errorKey !== null}
            aria-describedby={state.errorKey !== null ? errorId : undefined}
            disabled={pending || disabled}
            value={state.draft}
            className={cn(inputClassName, pending && "pr-7")}
            style={editInputStyle}
            onChange={(event) => change(event.currentTarget.value)}
            onBlur={onBlur}
            onKeyDown={onKeyDown}
          />
          {pending ? (
            <InlineSavingSpinner label={pendingAriaLabel} multiline />
          ) : null}
        </span>
      ) : (
        <span className={editControlClass} style={editControlStyle}>
          <Input
            id={controlId}
            size="sm"
            autoFocus
            type={type}
            inputMode={inputMode}
            autoComplete={autoComplete}
            maxLength={maxLength}
            aria-label={ariaLabel}
            aria-invalid={state.errorKey !== null}
            aria-describedby={state.errorKey !== null ? errorId : undefined}
            disabled={pending || disabled}
            value={state.draft}
            className={cn(inputClassName, pending && "pr-7")}
            style={editInputStyle}
            onChange={(event) => change(event.currentTarget.value)}
            onBlur={onBlur}
            onKeyDown={onKeyDown}
          />
          {pending ? (
            <InlineSavingSpinner label={pendingAriaLabel} multiline={false} />
          ) : null}
        </span>
      )}
      {state.errorKey ? (
        <InlineError
          id={errorId}
          message={t(state.errorKey as TranslationKey)}
          className={errorClassName}
        />
      ) : null}
    </span>
  );
};
