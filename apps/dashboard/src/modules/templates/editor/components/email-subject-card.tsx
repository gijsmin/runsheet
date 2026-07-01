import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@runsheet/ui/components/ui/popover";
import { cn } from "@runsheet/ui/lib/utils";
import { EditorContent } from "@tiptap/react";
import { PlusIcon } from "lucide-react";
import { useState } from "react";
import { VARIABLE_PILL_STYLE } from "../lib/editor-control-styles";
import { parseSubjectSegments } from "../lib/subject-variables";
import type {
  VariablePresentation,
  VariableScopeGroup,
} from "../registries/template-variable-catalog";
import { useSubjectEditor } from "./rich-text/use-subject-editor";
import { VariablePicker } from "./variable-picker";

// Mirror the `Input` primitive's chrome so the subject reads as a real field
// even though it's a contenteditable — same height/border/padding, with the
// focus + invalid rings driven from focus-within (focus lives on the inner
// ProseMirror, not this wrapper).
const FIELD_BASE =
  "flex h-9 min-w-0 flex-1 items-center rounded-md border bg-surface px-3 text-sm shadow-xs transition-[color,box-shadow]";

const SUBJECT_PROSE = cn(
  // leading-6 mirrors the section editor (EDITOR_PROSE / StaticRichText) so the
  // inline variable pills render at the same height (26px) as section-body
  // variables instead of the tighter line-height collapsing them.
  "min-w-0 flex-1 leading-6",
  "[&_.ProseMirror]:no-scrollbar [&_.ProseMirror]:overflow-x-auto [&_.ProseMirror]:whitespace-nowrap [&_.ProseMirror]:outline-none",
  "[&_.ProseMirror_p]:m-0",
  // Placeholder for the empty single-line doc (Tiptap's Placeholder extension).
  "[&_.is-editor-empty:first-child]:before:pointer-events-none [&_.is-editor-empty:first-child]:before:float-left [&_.is-editor-empty:first-child]:before:h-0 [&_.is-editor-empty:first-child]:before:text-text-4 [&_.is-editor-empty:first-child]:before:[content:attr(data-placeholder)]",
);

/** The always-editable rich subject field + its caret-inserting variable picker. */
const SubjectField = ({
  initialSubject,
  invalid,
  variableCatalog,
  onChange,
}: {
  initialSubject: string;
  invalid: boolean;
  variableCatalog: VariableScopeGroup[];
  onChange: (value: string) => void;
}) => {
  const t = useTranslation();
  const [open, setOpen] = useState(false);
  const editor = useSubjectEditor({
    initialSubject,
    placeholder: t("templates.editor.subject.placeholder"),
    ariaLabel: t("templates.editor.subject.label"),
    variableCatalog,
    onChange,
  });

  const insert = (entry: VariablePresentation) => {
    editor
      ?.chain()
      .focus()
      .insertContent({
        type: "variable",
        attrs: { scope: entry.scope, key: entry.key },
      })
      .run();
  };

  return (
    <>
      <div
        className={cn(
          FIELD_BASE,
          "overflow-hidden focus-within:border-ring focus-within:ring-3 focus-within:ring-brand-soft",
          invalid
            ? "border-destructive focus-within:border-destructive focus-within:ring-status-red-soft"
            : "border-input",
        )}
      >
        <EditorContent editor={editor} className={SUBJECT_PROSE} />
      </div>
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
        <PopoverContent
          align="end"
          className="w-72 p-0"
          aria-label={t("templates.editor.variablePicker.title")}
        >
          <VariablePicker
            variableCatalog={variableCatalog}
            onSelect={insert}
            onClose={() => setOpen(false)}
          />
        </PopoverContent>
      </Popover>
    </>
  );
};

/** Read-only viewers (non-managers) get a static pill rendering, no editor. */
const SubjectReadOnly = ({
  value,
  variableCatalog,
}: {
  value: string;
  variableCatalog: VariableScopeGroup[];
}) => {
  const t = useTranslation();
  const segments = parseSubjectSegments(value, variableCatalog);
  return (
    <div className={cn(FIELD_BASE, "gap-0.5 overflow-x-auto border-input")}>
      {value.trim() === "" ? (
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
    </div>
  );
};

/**
 * The attendee-email subject as a header band above the block canvas — a flat,
 * full-width strip in the editor chrome (matching v3), not a body card and not a
 * dotted-canvas card. It edits the persisted `templates.subject` string (NOT
 * part of `TemplateDocument`) through an always-editable single-line rich field
 * that renders inline variable pills; the `+ Variable` picker inserts at the
 * caret. Blank is the invalid/required state (save validation stays in the form).
 *
 * Desktop: label inline-left, field, `+ Variable` pinned right, helper below.
 * Mobile (`editor.attendee-email.mobile.png`): label above a full-width field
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
  const blank = value.trim() === "";
  return (
    <section className="shrink-0 border-border-1 border-b bg-canvas px-4 py-2.5 md:px-6">
      <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
        <span className="shrink-0 font-medium text-sm text-text-2">
          {t("templates.editor.subject.label")}
        </span>
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {readOnly ? (
            <SubjectReadOnly value={value} variableCatalog={variableCatalog} />
          ) : (
            <SubjectField
              initialSubject={value}
              invalid={blank}
              variableCatalog={variableCatalog}
              onChange={onChange}
            />
          )}
        </div>
      </div>

      {blank ? (
        <p className="mt-1.5 text-destructive text-xs">
          {t("templates.editor.subject.requiredHint")}
        </p>
      ) : null}
    </section>
  );
};
