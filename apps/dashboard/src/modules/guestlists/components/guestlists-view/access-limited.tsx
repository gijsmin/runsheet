import { useTranslation } from "@runsheet/i18n";
import {
  WorkspaceMain,
  WorkspacePaneBody,
  WorkspaceRoot,
} from "@runsheet/ui/components/layout/workspace";
import type { ReactNode } from "react";

export const GuestlistsAccessLimited = ({ topbar }: { topbar: ReactNode }) => {
  const t = useTranslation();
  return (
    <WorkspaceRoot>
      <WorkspaceMain pane="main" className="flex-1">
        {topbar}
        <WorkspacePaneBody className="grid place-items-center p-8">
          <div className="max-w-md text-center">
            <h1 className="font-semibold text-foreground text-xl">
              {t("guestlists.accessLimited.title")}
            </h1>
            <p className="mt-2 text-sm text-text-2">
              {t("guestlists.accessLimited.description")}
            </p>
          </div>
        </WorkspacePaneBody>
      </WorkspaceMain>
    </WorkspaceRoot>
  );
};
