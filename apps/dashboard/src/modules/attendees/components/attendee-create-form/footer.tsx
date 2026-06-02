import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { SaveIcon } from "lucide-react";

export const AttendeeCreateFooter = ({
  submitting,
  onCancel,
}: {
  submitting: boolean;
  onCancel: () => void;
}) => {
  const t = useTranslation();
  return (
    <div className="flex items-center justify-end gap-2 border-border-1 border-t bg-surface-2 px-5 py-3">
      <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
        {t("attendees.form.cancel")}
      </Button>
      <Button type="submit" size="sm" disabled={submitting}>
        <SaveIcon data-icon="inline-start" aria-hidden="true" />
        {t("attendees.form.create")}
      </Button>
    </div>
  );
};
