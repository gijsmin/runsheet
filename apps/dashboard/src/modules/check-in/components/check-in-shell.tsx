import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  WORKSPACE_DESKTOP_QUERY,
  WORKSPACE_PANE_SURFACE,
  WorkspaceRoot,
} from "@runsheet/ui/components/layout/workspace";
import { useMediaQuery } from "@runsheet/ui/hooks/use-media-query";
import { cn } from "@runsheet/ui/lib/utils";
import { ArrowLeftIcon } from "lucide-react";
import type { ReactNode } from "react";

type Props = {
  queue: ReactNode;
  detail: ReactNode;
  /** True once an attendee is selected (drives the mobile queue↔detail swap). */
  detailActive: boolean;
  onBack: () => void;
};

/**
 * Two-pane check-in surface: a narrow queue on the left and the larger detail
 * workspace on the right (the inverse of the attendees list). On mobile the
 * queue is the primary view and a selected attendee opens full-screen with a
 * back affordance.
 */
export const CheckInShell = ({
  queue,
  detail,
  detailActive,
  onBack,
}: Props) => {
  const t = useTranslation();
  const isDesktop = useMediaQuery(WORKSPACE_DESKTOP_QUERY);

  if (!isDesktop) {
    return (
      <WorkspaceRoot>
        <main className={cn(WORKSPACE_PANE_SURFACE, "flex-1")}>
          {detailActive ? (
            <div className="flex h-full flex-col">
              <div className="flex shrink-0 items-center gap-2 border-border-1 border-b bg-surface-2 px-2 py-2">
                <Button variant="ghost" size="sm" onClick={onBack}>
                  <ArrowLeftIcon className="size-4" />
                  {t("events.checkIn.mobile.back")}
                </Button>
              </div>
              <div className="min-h-0 flex-1">{detail}</div>
            </div>
          ) : (
            queue
          )}
        </main>
      </WorkspaceRoot>
    );
  }

  return (
    <WorkspaceRoot>
      <div
        className={cn(
          WORKSPACE_PANE_SURFACE,
          "w-[clamp(330px,32%,460px)] shrink-0",
        )}
      >
        {queue}
      </div>
      <main className={cn(WORKSPACE_PANE_SURFACE, "flex-1")}>{detail}</main>
    </WorkspaceRoot>
  );
};
