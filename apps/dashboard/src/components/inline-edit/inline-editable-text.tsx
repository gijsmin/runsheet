import { useTranslation } from "@runsheet/i18n";
import { Input } from "@runsheet/ui/components/ui/input";
import { Textarea } from "@runsheet/ui/components/ui/textarea";
import type { HTMLAttributes, KeyboardEvent } from "react";
import { useId, useRef } from "react";
import {
  getInlineEditKeyAction,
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

type InlineEditableTextProps = {
  label: string;
  /** The raw string the input seeds with / reads as (`null`/empty ⇒ placeholder). */
  value: string | null;
  /** Display string for the read state (defaults to the raw value). */
  display?: string | undefined;
  placeholder: string;
  required?: boolean | undefined;
  readOnly?: boolean | undefined;
  disabled?: boolean | undefined;
  /** HTML input type (text/tel/number/date/email/url). */
  type?: string | undefined;
  inputMode?: HTMLAttributes<HTMLInputElement>["inputMode"] | undefined;
  multiline?: boolean | undefined;
  className?: string | undefined;
  /** Normalize a raw input string into the value to persist, or return an error key. */
  validate: InlineValidator<string, string | null>;
  /** Persists the committed value (`null` clears an optional field). */
  commit: (value: string | null) => Promise<unknown>;
};

/**
 * Click-to-edit single-line (or multiline) text value. Reads as plain text;
 * clicking focuses an input seeded with the stored value. Enter commits, blur
 * commits when changed + valid, Escape cancels. Unchanged commits skip the
 * mutation (`getInlineCommit` no-op).
 */
export const InlineEditableText = ({
  label,
  value,
  display,
  placeholder,
  required,
  readOnly,
  disabled,
  type = "text",
  inputMode,
  multiline,
  className,
  validate,
  commit,
}: InlineEditableTextProps) => {
  const t = useTranslation();
  const controlId = useId();
  const errorId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const {
    state,
    beginEdit,
    cancel,
    change,
    commitNow,
    pending,
    requestRefocus,
  } = useInlineEdit<string, string | null>({
    value,
    triggerRef,
    toDraft: () => value ?? "",
    validate,
    // null and "" are equal so a cleared optional value that was already empty
    // is a no-op.
    equals: inlineTextValueEquals,
    commit,
  });

  const readDisplay = display ?? value ?? "";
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

  const onBlur = () => settle("save");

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
        />
      ) : multiline ? (
        <Textarea
          id={controlId}
          rows={3}
          autoFocus
          className="-mx-2 w-full px-2 text-left text-xs"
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
          className="-mx-2 w-full px-2 text-left"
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
        <InlineError id={errorId} message={t(state.errorKey)} />
      ) : null}
    </InlineEditableField>
  );
};
