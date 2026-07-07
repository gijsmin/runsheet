import { useTranslation } from "@runsheet/i18n";
import { WorkspacePaneTopbar } from "@runsheet/ui/components/layout/workspace-topbar";
import { Link } from "@tanstack/react-router";
import { ChevronRightIcon, CloudCheck } from "lucide-react";
import { TEMPLATES_INDEX_TO } from "../lib/template-routes";
import type { SaveState } from "./save-bar";

type TemplateEditorTopbarProps = {
  workspaceSlug: string;
  eventSlug: string;
  current: string;
  canManage: boolean;
  saveState: SaveState;
  /** A new template that has never been saved shows "Not saved yet", not "All changes saved". */
  neverSaved: boolean;
};

/** Desktop editor topbar with route breadcrumb and compact save status. */
export const TemplateEditorTopbar = ({
  workspaceSlug,
  eventSlug,
  current,
  canManage,
  saveState,
  neverSaved,
}: TemplateEditorTopbarProps) => {
  const t = useTranslation();
  return (
    <WorkspacePaneTopbar
      showSidebarTrigger
      sidebarTriggerLabel={t("shell.topbar.openSidebar")}
      title={
        <EditorBreadcrumb
          workspaceSlug={workspaceSlug}
          eventSlug={eventSlug}
          current={current}
        />
      }
      action={
        canManage ? (
          <SaveStatusIndicator state={saveState} neverSaved={neverSaved} />
        ) : undefined
      }
    />
  );
};

const EditorBreadcrumb = ({
  workspaceSlug,
  eventSlug,
  current,
}: {
  workspaceSlug: string;
  eventSlug: string;
  current: string;
}) => {
  const t = useTranslation();
  return (
    <span className="flex min-w-0 items-center gap-1.5">
      <Link
        to={TEMPLATES_INDEX_TO}
        params={{ workspaceSlug, eventSlug }}
        className="shrink-0 font-normal text-muted-foreground text-sm hover:text-foreground"
      >
        {t("templates.title")}
      </Link>
      <ChevronRightIcon
        className="size-3.5 shrink-0 text-text-4"
        aria-hidden="true"
      />
      <span className="min-w-0 truncate font-medium text-sm text-foreground">
        {current}
      </span>
    </span>
  );
};

const SaveStatusIndicator = ({
  state,
  neverSaved,
}: {
  state: SaveState;
  neverSaved: boolean;
}) => {
  const t = useTranslation();
  if (state === "saving") {
    return (
      <span className="flex items-center gap-1.5 text-text-2 text-xs">
        <span className="size-2 rounded-full bg-status-blue" />
        {t("templates.save.saving")}
      </span>
    );
  }
  if (state === "dirty") {
    return (
      <span className="flex items-center gap-1.5 text-status-yellow-fg text-xs">
        <span className="size-2 rounded-full bg-status-yellow" />
        {t("templates.save.unsaved")}
      </span>
    );
  }
  if (state === "error") {
    return (
      <span className="flex items-center gap-1.5 text-status-red text-xs">
        <span className="size-2 rounded-full bg-status-red" />
        {t("templates.save.error")}
      </span>
    );
  }
  if (neverSaved) {
    return (
      <span className="flex items-center gap-1.5 text-text-3 text-xs">
        <span className="size-2 rounded-full bg-text-4" />
        {t("templates.save.notSavedYet")}
      </span>
    );
  }
  return (
    <span className="flex items-center gap-1.5 text-status-green-fg text-xs">
      <CloudCheck className="size-4" aria-hidden="true" />
      {t("templates.save.allSaved")}
    </span>
  );
};
