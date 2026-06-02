import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { Input } from "@runsheet/ui/components/ui/input";
import { cn } from "@runsheet/ui/lib/utils";
import { PencilIcon } from "lucide-react";
import { type KeyboardEvent, useId, useRef } from "react";
import { useInlineEdit } from "@/modules/attendees/components/inline-editable-field";
import { buildHeaderEmailPresentation } from "@/modules/attendees/lib/attendee-detail-header-model";
import {
  inlineTextValueEquals,
  validateInlineEmail,
  validateInlineName,
} from "@/modules/attendees/lib/inline-edit";

export const HeaderName = ({
  name,
  canEdit,
  onSave,
}: {
  name: string;
  canEdit: boolean;
  onSave: (value: string) => Promise<unknown>;
}) => {
  const t = useTranslation();
  const errorId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const editLabel = t("attendees.overview.editFieldAria", {
    field: t("attendees.fields.name"),
  });
  const {
    state,
    beginEdit,
    cancel,
    change,
    commitNow,
    pending,
    requestRefocus,
  } = useInlineEdit<string, string>({
    value: name,
    triggerRef,
    toDraft: () => name,
    validate: validateInlineName,
    equals: (next, base) => next.trim() === base.trim(),
    commit: onSave,
  });

  // Enter/Escape return focus to the read trigger (a11y); blur leaves it alone.
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      requestRefocus();
      commitNow(state.draft);
    } else if (event.key === "Escape") {
      event.preventDefault();
      requestRefocus();
      cancel();
    }
  };

  const headingClass =
    "min-w-0 truncate font-semibold text-base text-foreground leading-6 tracking-[-0.01em]";

  if (!canEdit) {
    return <h2 className={headingClass}>{name}</h2>;
  }

  if (state.mode === "edit") {
    return (
      <>
        <Input
          size="sm"
          autoFocus
          aria-label={t("attendees.fields.name")}
          aria-invalid={state.errorKey !== null}
          aria-describedby={state.errorKey !== null ? errorId : undefined}
          disabled={pending}
          value={state.draft}
          // Borderless input matching the read button's box (`-ml-1 px-1`, no
          // border) so click→edit never shifts the text; the subtle fill + focus
          // ring carry the edit affordance.
          className="-ml-1 h-7 w-full border-0 bg-surface-2 px-1 py-0.5 font-semibold text-base leading-6 tracking-[-0.01em] shadow-none"
          onChange={(event) => change(event.currentTarget.value)}
          onBlur={() => commitNow(state.draft)}
          onKeyDown={onKeyDown}
        />
        {state.errorKey ? (
          <p id={errorId} role="alert" className="text-destructive text-xs">
            {t(state.errorKey as TranslationKey)}
          </p>
        ) : null}
      </>
    );
  }

  return (
    <h2 className={headingClass}>
      <button
        ref={triggerRef}
        type="button"
        aria-label={editLabel}
        onClick={beginEdit}
        className="group/header-edit -mx-1 flex w-full min-w-0 items-center gap-1.5 rounded-md px-1 py-0.5 text-left outline-none transition-colors hover:bg-hover focus-visible:ring-2 focus-visible:ring-brand-soft"
      >
        <span className="min-w-0 truncate">{name}</span>
        <HeaderEditPencil />
      </button>
    </h2>
  );
};

export const HeaderEmail = ({
  email,
  canEdit,
  onSave,
}: {
  email: string | null;
  canEdit: boolean;
  onSave: (value: string | null) => Promise<unknown>;
}) => {
  const t = useTranslation();
  const errorId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const editLabel = t("attendees.overview.editFieldAria", {
    field: t("attendees.fields.email"),
  });
  const presentation = buildHeaderEmailPresentation({
    email,
    canEdit,
    placeholder: t("attendees.detail.addEmail"),
  });
  const {
    state,
    beginEdit,
    cancel,
    change,
    commitNow,
    pending,
    requestRefocus,
  } = useInlineEdit<string, string | null>({
    value: email,
    triggerRef,
    toDraft: () => email ?? "",
    validate: validateInlineEmail,
    equals: inlineTextValueEquals,
    commit: onSave,
  });

  // Enter/Escape return focus to the read trigger (a11y); blur leaves it alone.
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      requestRefocus();
      commitNow(state.draft);
    } else if (event.key === "Escape") {
      event.preventDefault();
      requestRefocus();
      cancel();
    }
  };

  if (presentation.kind === "hidden") return null;

  if (presentation.kind === "static") {
    return (
      <p className="mt-0.5 min-w-0 truncate text-[12.5px] text-text-2 leading-5">
        {presentation.label}
      </p>
    );
  }

  if (state.mode === "edit") {
    return (
      <>
        <Input
          size="sm"
          autoFocus
          type="email"
          aria-label={t("attendees.fields.email")}
          aria-invalid={state.errorKey !== null}
          aria-describedby={state.errorKey !== null ? errorId : undefined}
          disabled={pending}
          value={state.draft}
          // Borderless input matching the read button's box (`-ml-1 px-1`) so
          // click→edit never shifts the email line.
          className="-ml-1 mt-0.5 h-6 w-full border-0 bg-surface-2 px-1 py-0.5 text-[12.5px] leading-5 shadow-none"
          onChange={(event) => change(event.currentTarget.value)}
          onBlur={() => commitNow(state.draft)}
          onKeyDown={onKeyDown}
        />
        {state.errorKey ? (
          <p id={errorId} role="alert" className="text-destructive text-xs">
            {t(state.errorKey as TranslationKey)}
          </p>
        ) : null}
      </>
    );
  }

  return (
    <button
      ref={triggerRef}
      type="button"
      aria-label={editLabel}
      onClick={beginEdit}
      className={cn(
        "group/header-edit -mx-1 mt-0.5 flex w-full min-w-0 items-center gap-1.5 rounded-md px-1 py-0.5 text-left text-[12.5px] leading-5 outline-none transition-colors hover:bg-hover focus-visible:ring-2 focus-visible:ring-brand-soft",
        presentation.muted ? "text-text-3" : "text-text-2",
      )}
    >
      <span className="min-w-0 truncate">{presentation.label}</span>
      <HeaderEditPencil />
    </button>
  );
};

const HeaderEditPencil = () => (
  <PencilIcon
    className="size-3 shrink-0 text-text-3 opacity-0 transition-opacity group-hover/header-edit:opacity-100 group-focus-visible/header-edit:opacity-100"
    aria-hidden="true"
  />
);
