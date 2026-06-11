import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { cn } from "@runsheet/ui/lib/utils";
import { toast } from "sonner";
import { InlineEditableValue } from "@/components/inline-edit";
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
  const editLabel = t("attendees.overview.editFieldAria", {
    field: t("attendees.fields.name"),
  });
  const headingClass =
    "min-w-0 truncate font-semibold text-base text-foreground leading-6 tracking-[-0.01em]";

  if (!canEdit) {
    return <h2 className={headingClass}>{name}</h2>;
  }

  return (
    <h2 className={headingClass}>
      <InlineEditableValue<string>
        value={name}
        placeholder={name}
        ariaLabel={editLabel}
        validate={validateInlineName}
        equals={(next, base) => next.trim() === base.trim()}
        commit={onSave}
        pendingLabel={t("common.inlineEdit.saving")}
        onCommitError={(_, errorKey) =>
          toast.error(t(errorKey as TranslationKey))
        }
        previewClassName="-mx-1 w-full px-1 py-0.5 hover:bg-hover"
        inputClassName="-ml-1 h-7 w-full border-0 bg-surface-2 px-1 py-0.5 font-semibold text-base leading-6 tracking-normal shadow-none"
      />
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
  const editLabel = t("attendees.overview.editFieldAria", {
    field: t("attendees.fields.email"),
  });
  const presentation = buildHeaderEmailPresentation({
    email,
    canEdit,
    placeholder: t("attendees.detail.addEmail"),
  });

  if (presentation.kind === "hidden") return null;

  if (presentation.kind === "static") {
    return (
      <span className="min-w-0 break-all text-xs text-text-2 leading-5">
        {presentation.label}
      </span>
    );
  }

  return (
    <InlineEditableValue<string | null>
      value={email}
      display={presentation.label}
      placeholder={presentation.label}
      ariaLabel={editLabel}
      type="email"
      autoComplete="off"
      validate={validateInlineEmail}
      equals={inlineTextValueEquals}
      commit={onSave}
      pendingLabel={t("common.inlineEdit.saving")}
      onCommitError={(_, errorKey) =>
        toast.error(t(errorKey as TranslationKey))
      }
      matchPreviewWidth
      minWidth="10rem"
      previewTruncate={false}
      refocusOnKeyboardExit={false}
      className="-ml-1.5 inline-flex max-w-full"
      previewClassName={cn(
        "h-7 items-start border border-transparent px-1.5 pt-1 pb-0 text-xs leading-5 hover:bg-hover",
        presentation.muted ? "text-text-3" : "text-text-2",
      )}
      inputClassName="h-7 rounded-md bg-surface-2 px-1.5 text-xs leading-5 shadow-none focus-visible:ring-2 aria-invalid:ring-2 md:text-xs"
    />
  );
};
