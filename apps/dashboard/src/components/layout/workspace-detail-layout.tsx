import {
  WORKSPACE_DESKTOP_QUERY,
  WorkspaceMain,
  WorkspaceRoot,
  WorkspaceSide,
} from "@runsheet/ui/components/layout/workspace";
import { useMediaQuery } from "@runsheet/ui/hooks/use-media-query";
import { cn } from "@runsheet/ui/lib/utils";
import type { ReactNode } from "react";

type WorkspaceDetailLayoutProps = {
  mainPane: ReactNode;
  detailPane: ReactNode;
  detailActive: boolean;
  sideClassName: string;
  rootClassName?: string | undefined;
  mainClassName?: string | undefined;
};

/** Shared responsive master-detail workspace composition. Domain pages still
 *  own all pane content; this only centralizes the semantic main/side switch. */
export const WorkspaceDetailLayout = ({
  mainPane,
  detailPane,
  detailActive,
  sideClassName,
  rootClassName,
  mainClassName,
}: WorkspaceDetailLayoutProps) => {
  const isDesktop = useMediaQuery(WORKSPACE_DESKTOP_QUERY);

  return (
    <WorkspaceRoot {...(rootClassName ? { className: rootClassName } : {})}>
      {isDesktop ? (
        <WorkspaceMain
          key="main"
          pane="main"
          className={cn("flex-1", mainClassName)}
        >
          {mainPane}
        </WorkspaceMain>
      ) : (
        <WorkspaceMain
          key="main"
          pane={detailActive ? "detail" : "main"}
          className={cn("flex-1", mainClassName)}
        >
          {detailActive ? detailPane : mainPane}
        </WorkspaceMain>
      )}
      {isDesktop && detailActive ? (
        <WorkspaceSide key="detail" className={sideClassName}>
          {detailPane}
        </WorkspaceSide>
      ) : null}
    </WorkspaceRoot>
  );
};
