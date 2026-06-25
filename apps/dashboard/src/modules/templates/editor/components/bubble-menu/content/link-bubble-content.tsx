/**
 * Presentation + actions for the link editor — Layer D content. Shared by the
 * desktop Tiptap BubbleMenu (variant "bubble") and the mobile bottom Sheet
 * (variant "sheet"). It owns NO editor state: the host surface supplies the
 * value/validity and the apply/remove/open/cancel handlers. Enter applies,
 * Escape cancels. Uses the existing @runsheet/ui primitives.
 */
import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { Input } from "@runsheet/ui/components/ui/input";
import { ExternalLinkIcon, Trash2Icon } from "lucide-react";
import type { KeyboardEvent, Ref } from "react";
import { EDITOR_ICON_BUTTON_CLASS } from "../../../lib/editor-control-styles";

export type LinkBubbleContentProps = {
  /** Desktop compact bar vs mobile sheet form. */
  variant: "bubble" | "sheet";
  /** Current input value (draft or the active href). */
  value: string;
  /** Whether `value` is empty or a safe, normalizable URL. */
  isValid: boolean;
  /** No existing link mark — the create flow (hides Remove). */
  isCreateMode: boolean;
  /** The current href is a safe link that can be opened. */
  canOpen: boolean;
  /** Read-only/disabled editing. */
  disabled: boolean;
  inputRef?: Ref<HTMLInputElement>;
  autoFocus?: boolean;
  onChange: (next: string) => void;
  onApply: () => void;
  onRemove: () => void;
  onOpen: () => void;
  onCancel: () => void;
  onInputFocus?: () => void;
  onInputBlur?: () => void;
};

const ERROR_ID = "editor-link-url-error";

export const LinkBubbleContent = ({
  variant,
  value,
  isValid,
  isCreateMode,
  canOpen,
  disabled,
  inputRef,
  autoFocus,
  onChange,
  onApply,
  onRemove,
  onOpen,
  onCancel,
  onInputFocus,
  onInputBlur,
}: LinkBubbleContentProps) => {
  const t = useTranslation();
  const showError = !isValid;

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      onApply();
    } else if (event.key === "Escape") {
      event.preventDefault();
      onCancel();
    }
  };

  const input = (
    <Input
      ref={inputRef}
      autoFocus={autoFocus}
      size="sm"
      aria-label={t("templates.editor.link.url")}
      aria-invalid={showError}
      aria-describedby={showError ? ERROR_ID : undefined}
      placeholder={t("templates.editor.toolbar.linkPlaceholder")}
      value={value}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value)}
      onKeyDown={onKeyDown}
      onFocus={onInputFocus}
      onBlur={onInputBlur}
      className={variant === "bubble" ? "h-7 w-56" : "w-full"}
    />
  );

  const error = showError ? (
    <p id={ERROR_ID} role="alert" className="text-destructive text-xs">
      {t("templates.editor.link.invalidUrl")}
    </p>
  ) : null;

  if (variant === "sheet") {
    return (
      <div className="flex flex-col gap-3 p-4">
        <div className="flex flex-col gap-1.5">
          {input}
          {error}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={disabled || !canOpen}
            onClick={onOpen}
          >
            <ExternalLinkIcon className="size-4" data-icon="inline-start" />
            {t("templates.editor.link.open")}
          </Button>
          {!isCreateMode ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={disabled}
              onClick={onRemove}
            >
              <Trash2Icon className="size-4" data-icon="inline-start" />
              {t("templates.editor.link.remove")}
            </Button>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-0.5 p-1.5">
      <div className="flex items-center gap-1">
        {input}
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          className={EDITOR_ICON_BUTTON_CLASS}
          disabled={disabled || !canOpen}
          aria-label={t("templates.editor.link.open")}
          onClick={onOpen}
        >
          <ExternalLinkIcon className="size-4" />
        </Button>
        {!isCreateMode ? (
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            className={EDITOR_ICON_BUTTON_CLASS}
            disabled={disabled}
            aria-label={t("templates.editor.link.remove")}
            onClick={onRemove}
          >
            <Trash2Icon className="size-4" />
          </Button>
        ) : null}
      </div>
      {error ? <div className="px-1">{error}</div> : null}
    </div>
  );
};
