import { useTranslation } from "@runsheet/i18n";
import { WorkspacePaneFooter } from "@runsheet/ui/components/layout/workspace";
import { Button } from "@runsheet/ui/components/ui/button";
import { Checkbox } from "@runsheet/ui/components/ui/checkbox";

/**
 * Sticky create footer: Cancel on the left; a "Create another after saving"
 * checkbox and the primary "Create attendee" action on the right. The primary
 * action stays disabled until the name is valid (and while submitting), matching
 * the detail pane's decision-bar primary styling.
 */
export const CreatePaneFooter = ({
  canSubmit,
  submitting,
  createAnother,
  onCreateAnotherChange,
  onCancel,
  onSubmit,
}: {
  canSubmit: boolean;
  submitting: boolean;
  createAnother: boolean;
  onCreateAnotherChange: (next: boolean) => void;
  onCancel: () => void;
  onSubmit: () => void;
}) => {
  const t = useTranslation();

  return (
    <WorkspacePaneFooter className="justify-between gap-2 px-4 py-2.5">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        disabled={submitting}
        className="h-8 px-3"
        onClick={onCancel}
      >
        {t("attendees.create.cancel")}
      </Button>
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <Checkbox
            id="create-attendee-another"
            checked={createAnother}
            disabled={submitting}
            onCheckedChange={(checked) =>
              onCreateAnotherChange(checked === true)
            }
          />
          <label
            htmlFor="create-attendee-another"
            className="cursor-pointer text-text-2 text-xs"
          >
            {t("attendees.create.createAnother")}
          </label>
        </div>
        <Button
          type="button"
          size="sm"
          disabled={!canSubmit || submitting}
          className="h-8 px-4"
          onClick={onSubmit}
        >
          {t("attendees.create.submit")}
        </Button>
      </div>
    </WorkspacePaneFooter>
  );
};
