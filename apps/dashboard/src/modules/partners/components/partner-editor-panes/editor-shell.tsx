import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { Label } from "@runsheet/ui/components/ui/label";
import { XIcon } from "lucide-react";
import type { ReactNode } from "react";

export const EditorField = ({
  label,
  required,
  help,
  children,
}: {
  label: string;
  required?: boolean;
  help?: string;
  children: ReactNode;
}) => (
  <div className="grid gap-1.5">
    <Label className="text-sm text-text-2">
      {label}
      {required ? <span className="text-destructive">*</span> : null}
    </Label>
    {children}
    {help ? <p className="text-xs text-text-3">{help}</p> : null}
  </div>
);

export const EditorHeader = ({
  title,
  description,
  onClose,
}: {
  title: string;
  description: string;
  onClose: () => void;
}) => {
  const t = useTranslation();
  return (
    <div className="flex shrink-0 items-start justify-between gap-3 border-border-1 border-b px-5 py-4">
      <div className="min-w-0">
        <h2 className="truncate font-semibold text-lg leading-6">{title}</h2>
        <p className="mt-0.5 text-sm text-text-3">{description}</p>
      </div>
      <Button type="button" variant="ghost" size="icon-sm" onClick={onClose}>
        <span className="sr-only">{t("partners.drawer.close")}</span>
        <XIcon className="size-4" aria-hidden="true" />
      </Button>
    </div>
  );
};

export const EditorFooter = ({
  submitLabel,
  saving,
  onCancel,
}: {
  submitLabel: string;
  saving: boolean;
  onCancel: () => void;
}) => {
  const t = useTranslation();
  return (
    <div className="flex shrink-0 items-center justify-between border-border-1 border-t bg-surface-2 px-5 py-3">
      <span className="text-sm text-text-3">{t("partners.actions.save")}</span>
      <div className="flex items-center gap-2">
        <Button type="button" variant="ghost" onClick={onCancel}>
          {t("partners.actions.cancel")}
        </Button>
        <Button type="submit" disabled={saving}>
          {submitLabel}
        </Button>
      </div>
    </div>
  );
};
