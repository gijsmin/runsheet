import { useTranslation } from "@runsheet/i18n";
import { WorkspacePaneFooter } from "@runsheet/ui/components/layout/workspace";
import { Button } from "@runsheet/ui/components/ui/button";
import { SaveIcon } from "lucide-react";
import type { GuestlistDetailMode } from "@/modules/guestlists/components/types";

type GuestlistDetailFooterProps = {
  modeKind: GuestlistDetailMode["kind"];
  detailsDisabled: boolean;
  dirty: boolean;
  onCancel: () => void;
};

/** Renders cancel/save actions for create and edit guestlist modes. */
export const GuestlistDetailFooter = ({
  modeKind,
  detailsDisabled,
  dirty,
  onCancel,
}: GuestlistDetailFooterProps) => {
  const t = useTranslation();
  return (
    <WorkspacePaneFooter>
      <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
        {t("guestlists.actions.cancel")}
      </Button>
      <Button
        type="submit"
        size="sm"
        className="flex-1"
        disabled={detailsDisabled || !dirty}
      >
        <SaveIcon data-icon="inline-start" aria-hidden="true" />
        {modeKind === "create"
          ? t("guestlists.actions.createGuestlist")
          : t("guestlists.actions.saveChanges")}
      </Button>
    </WorkspacePaneFooter>
  );
};
