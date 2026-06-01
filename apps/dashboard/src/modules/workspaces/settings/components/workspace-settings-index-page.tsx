import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { Button } from "@runsheet/ui/components/ui/button";
import { Skeleton } from "@runsheet/ui/components/ui/skeleton";
import type { ActiveWorkspace } from "@/modules/workspaces/context/workspace-context";
import {
  useWorkspaceSettings,
  type WorkspaceSettingsRecord,
} from "@/modules/workspaces/settings/api/use-workspace-settings";
import { DangerZoneSection } from "@/modules/workspaces/settings/components/danger-zone-section";
import { TimeRegionSection } from "@/modules/workspaces/settings/components/time-region-section";
import { WorkspaceSettingsForm } from "@/modules/workspaces/settings/components/workspace-settings-form";

type WorkspaceSettingsIndexPageProps = {
  activeWorkspace: ActiveWorkspace;
};

/** Index page for the workspace settings route. */
export const WorkspaceSettingsIndexPage = ({
  activeWorkspace,
}: WorkspaceSettingsIndexPageProps) => {
  const t = useTranslation();
  const settings = useWorkspaceSettings(activeWorkspace.slug);
  const settingsWorkspace = settings.workspace;
  const workspace = (settingsWorkspace ?? activeWorkspace) as
    | WorkspaceSettingsRecord
    | ActiveWorkspace;
  const hasSettingsError = settings.error !== null;
  const settingsReadOnly = settings.fetching || hasSettingsError;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col py-6 md:px-10">
      <header className="mb-6 md:mb-9 flex flex-col gap-1.5">
        <h1 className="text-lg md:text-2xl font-semibold leading-tight tracking-tight text-foreground">
          {t("workspaceSettings.title")}
        </h1>
        <p className="text-xs max-w-150 text-settings-subtitle text-text-3">
          {t("workspaceSettings.subtitle", { name: workspace.name })}
        </p>
      </header>
      {settings.error ? (
        <AlertMessage title={t("workspaceSettings.errors.loadFailed")}>
          <Button
            type="button"
            variant="link"
            size="sm"
            className="h-auto p-0"
            onClick={() => settings.refetch({ requestPolicy: "network-only" })}
          >
            {t("common.refresh")}
          </Button>
        </AlertMessage>
      ) : null}

      {settings.fetching && !settings.workspace ? (
        <WorkspaceSettingsSkeleton />
      ) : (
        <div className="flex flex-col gap-12">
          <WorkspaceSettingsForm
            readOnly={settingsReadOnly}
            workspace={workspace as WorkspaceSettingsRecord}
          />
          {settingsWorkspace ? (
            <TimeRegionSection
              readOnly={settingsReadOnly}
              workspace={settingsWorkspace}
            />
          ) : null}
          <DangerZoneSection workspace={activeWorkspace} />
        </div>
      )}
    </div>
  );
};

const WorkspaceSettingsSkeleton = () => (
  <div className="flex flex-col gap-4">
    <Skeleton className="h-6 w-32" />
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <SkeletonRow />
      <SkeletonRow />
      <SkeletonRow />
    </div>
  </div>
);

const SkeletonRow = () => (
  <div className="grid min-h-17 gap-4 border-border-1 border-b px-5.5 py-4.5 last:border-b-0 md:flex md:items-center md:justify-between md:gap-7">
    <div className="flex flex-col gap-2">
      <Skeleton className="h-5 w-40" />
      <Skeleton className="h-4 w-72 max-w-full" />
    </div>
    <div className="flex justify-end md:w-75">
      <Skeleton className="h-8 w-full max-w-55" />
    </div>
  </div>
);
