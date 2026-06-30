import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { Input } from "@runsheet/ui/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@runsheet/ui/components/ui/popover";
import { cn } from "@runsheet/ui/lib/utils";
import { PlusIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { VARIABLE_PILL_STYLE } from "../lib/editor-control-styles";
import {
  formatSubjectVariable,
  parseSubjectSegments,
} from "../lib/subject-variables";
import type {
  VariablePresentation,
  VariableScopeGroup,
} from "../registries/template-variable-catalog";

/**
 * The attendee-email subject as a header bar above the block canvas — a flat
 * full-width strip in the editor chrome (matching v3), not a body card. It is
 * the persisted `templates.subject` string, NOT part of `TemplateDocument`.
 * When idle the field renders the subject with inline variable pills; focusing
 * it swaps to a plain input over the raw `{{ scope.key }}` tokens, with a
 * variable picker that inserts at the caret. Blank is the invalid/required
 * state (save validation stays in the form).
 *
 * Desktop: label inline-left, value, `+ Variable` pinned right, helper below.
 * Mobile (`editor.attendee-email.mobile.png`): label above a full-width input
 * row with a `+` icon button on the right; the helper is hidden.
 */
export const EmailSubjectCard = ({
  value,
  onChange,
  variableCatalog,
  readOnly,
}: {
  value: string;
  onChange: (value: string) => void;
  variableCatalog: VariableScopeGroup[];
  readOnly: boolean;
}) => {
  const t = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);
  const caretRef = useRef<number | null>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);

  const blank = value.trim() === "";
  const segments = parseSubjectSegments(value, variableCatalog);
  // Raw input while editing (or while empty, so it's immediately typeable); the
  // pretty inline-pill display otherwise.
  const showInput = !readOnly && (editing || blank);

  // Focus the input when entering edit mode from the display (or after insert).
  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  const trackCaret = () => {
    caretRef.current = inputRef.current?.selectionStart ?? null;
  };

  const insert = (entry: VariablePresentation) => {
    const token = formatSubjectVariable(entry.scope, entry.key);
    const pos = caretRef.current ?? value.length;
    onChange(`${value.slice(0, pos)}${token}${value.slice(pos)}`);
    setOpen(false);
    setEditing(true);
    requestAnimationFrame(() => {
      const input = inputRef.current;
      if (!input) return;
      input.focus();
      const caret = pos + token.length;
      input.setSelectionRange(caret, caret);
      caretRef.current = caret;
    });
  };

  return (
    <section className="shrink-0 bg-canvas px-4 pb-3 md:px-6">
      <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
        <span className="shrink-0 font-medium text-sm text-text-2">
          {t("templates.editor.subject.label")}
        </span>
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {showInput ? (
            <Input
              ref={inputRef}
              value={value}
              disabled={readOnly}
              maxLength={200}
              aria-invalid={blank}
              aria-label={t("templates.editor.subject.label")}
              placeholder={t("templates.editor.subject.placeholder")}
              onChange={(event) => onChange(event.target.value)}
              onFocus={() => setEditing(true)}
              onBlur={() => setEditing(false)}
              onSelect={trackCaret}
              onKeyUp={trackCaret}
              onClick={trackCaret}
              className="h-9 min-w-0 flex-1"
            />
          ) : (
            <button
              type="button"
              disabled={readOnly}
              aria-label={t("templates.editor.subject.label")}
              onClick={() => setEditing(true)}
              className={cn(
                "flex h-9 min-w-0 flex-1 items-center gap-0.5 overflow-x-auto rounded-md border bg-surface px-3 text-left text-sm text-text-1 sm:border-transparent sm:bg-transparent sm:px-2",
                blank ? "border-destructive" : "border-input",
              )}
            >
              {blank ? (
                <span className="text-text-4">
                  {t("templates.editor.subject.placeholder")}
                </span>
              ) : (
                segments.map((segment, index) =>
                  segment.type === "text" ? (
                    <span key={index} className="whitespace-pre">
                      {segment.text}
                    </span>
                  ) : (
                    <span
                      key={index}
                      className="mx-0.5 inline-flex shrink-0 items-center rounded-sm border px-1.5 py-0.5 font-medium font-mono text-xs"
                      style={VARIABLE_PILL_STYLE}
                    >
                      {segment.label}
                    </span>
                  ),
                )
              )}
            </button>
          )}
          {readOnly ? null : (
            <Popover open={open} onOpenChange={setOpen}>
              <PopoverTrigger
                render={
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-9 shrink-0"
                  />
                }
              >
                <PlusIcon className="size-4" />
                <span className="hidden sm:inline">
                  {t("templates.editor.subject.variable")}
                </span>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-64 p-1">
                {variableCatalog.map((group) => (
                  <div key={group.scope} className="mb-1">
                    <p className="px-2 py-1 font-medium text-[11px] text-text-4 uppercase tracking-wide">
                      {group.scopeLabel}
                    </p>
                    {group.entries.map((entry) => (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => insert(entry)}
                        className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm hover:bg-muted"
                      >
                        <span className="truncate">{entry.label}</span>
                      </button>
                    ))}
                  </div>
                ))}
              </PopoverContent>
            </Popover>
          )}
        </div>
      </div>

      {blank ? (
        <p className="mt-1.5 text-destructive text-xs">
          {t("templates.editor.subject.requiredHint")}
        </p>
      ) : (
        <p className="mt-1.5 hidden text-text-3 text-xs sm:block">
          {t("templates.editor.subject.helper")}
        </p>
      )}
    </section>
  );
};
