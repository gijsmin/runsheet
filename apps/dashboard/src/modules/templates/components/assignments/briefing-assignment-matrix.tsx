import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { EmptyStateCard } from "@runsheet/ui/components/feedback/empty-state-card";
import {
  WorkspaceMain,
  WorkspaceRoot,
} from "@runsheet/ui/components/layout/workspace";
import { WorkspacePaneTopbar } from "@runsheet/ui/components/layout/workspace-topbar";
import { Skeleton } from "@runsheet/ui/components/ui/skeleton";
import { ListChecksIcon } from "lucide-react";
import type { BriefingAssignmentRow } from "../../lib/briefing-assignment-rows";
import {
  BriefingAssignmentSelect,
  type BriefingTemplateOption,
} from "./briefing-assignment-select";
import { BriefingEventDefaultRow } from "./briefing-event-default-row";

export type BriefingAssignmentMatrixProps = {
  rows: readonly BriefingAssignmentRow[];
  templates: readonly BriefingTemplateOption[];
  /** Whether the viewer may change assignments (`event.templates.manage`). */
  canManage: boolean;
  /** Initial-load skeleton (only while there is nothing to show yet). */
  fetching: boolean;
  hasError: boolean;
  /** A row mutation is in flight; controls are disabled meanwhile. */
  pending: boolean;
  /** Topbar back-link href to the templates list. */
  backHref: string;
  onSelect: (row: BriefingAssignmentRow, value: string) => void;
};

/**
 * Presentational briefing-assignment matrix: one row per guestlist plus the
 * disabled event-default row. Router/urql-free and fully prop-driven so every
 * state (populated / empty / loading / error / read-only) is storyable. The
 * container derives rows + templates and owns fetching, permissions, and the
 * set/clear mutations.
 */
export const BriefingAssignmentMatrix = ({
  rows,
  templates,
  canManage,
  fetching,
  hasError,
  pending,
  backHref,
  onSelect,
}: BriefingAssignmentMatrixProps) => {
  const t = useTranslation();

  const renderBody = () => {
    if (fetching) {
      return (
        <div className="flex flex-col gap-2 p-4">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      );
    }
    if (hasError) {
      return (
        <AlertMessage tone="error" className="m-4">
          {t("templates.assignments.error")}
        </AlertMessage>
      );
    }

    return (
      <div className="flex min-w-0 flex-col gap-4 p-4 md:p-5">
        <p className="max-w-2xl text-text-2 text-xs leading-5">
          {t("templates.assignments.description")}
        </p>
        {templates.length === 0 ? (
          <AlertMessage tone="warning">
            {t("templates.assignments.noTemplates")}
          </AlertMessage>
        ) : null}
        <div className="overflow-hidden rounded-lg border border-border bg-surface">
          <div className="grid grid-cols-[1fr_auto] items-center gap-3 border-border-1 border-b bg-surface-2 px-4 py-2">
            <span className="font-medium text-text-3 text-xs uppercase tracking-wide">
              {t("templates.assignments.columns.guestlist")}
            </span>
            <span className="font-medium text-text-3 text-xs uppercase tracking-wide">
              {t("templates.assignments.columns.briefing")}
            </span>
          </div>
          <BriefingEventDefaultRow />
          {rows.length === 0 ? (
            <EmptyStateCard
              variant="plain"
              size="compact"
              icon={ListChecksIcon}
              title={t("templates.assignments.empty.title")}
              description={t("templates.assignments.empty.description")}
              className="border-border-1 border-t"
            />
          ) : (
            rows.map((row) => (
              <div
                key={row.guestlistId}
                className="grid grid-cols-[1fr_auto] items-center gap-3 border-border-1 border-t px-4 py-2.5"
              >
                <span className="min-w-0 truncate text-sm text-text-1">
                  {row.guestlistName}
                </span>
                <BriefingAssignmentSelect
                  row={row}
                  templates={templates}
                  disabled={!canManage}
                  pending={pending}
                  onSelect={(value) => onSelect(row, value)}
                />
              </div>
            ))
          )}
        </div>
      </div>
    );
  };

  return (
    <WorkspaceRoot>
      <WorkspaceMain className="flex-1">
        <WorkspacePaneTopbar
          showSidebarTrigger
          sidebarTriggerLabel={t("shell.topbar.openSidebar")}
          breadcrumbs={[
            {
              label: t("templates.assignments.breadcrumbBack"),
              href: backHref,
            },
            { label: t("templates.assignments.title") },
          ]}
        />
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-canvas">
          {renderBody()}
        </div>
      </WorkspaceMain>
    </WorkspaceRoot>
  );
};
