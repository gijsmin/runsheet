import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { Button } from "@runsheet/ui/components/ui/button";
import { Link, useRouter } from "@tanstack/react-router";
import { ArrowRightIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { routes } from "@/lib/routes";
import { readLastWorkspaceSlug, writeLastWorkspaceSlug } from "@/lib/storage";
import { useLogout } from "@/modules/auth/api/use-logout";
import { AuthCard } from "@/modules/auth/components/auth-card";
import { AuthFooter } from "@/modules/auth/components/auth-footer";
import type { AppBootstrapState } from "@/modules/auth/lib/app-bootstrap-state";
import { WorkspacePickerRow } from "@/modules/workspaces/components/workspace-picker-row";
import {
  getDefaultWorkspaceSlug,
  splitWorkspaceMemberships,
} from "@/modules/workspaces/lib/workspace-selection";

type WorkspaceMembership = Extract<
  AppBootstrapState,
  { status: "authenticated" }
>["memberships"][number];

type Props = {
  memberships: readonly WorkspaceMembership[];
  deactivatedSlug?: string | undefined;
  restoredSlug?: string | undefined;
};

/** Workspace selection screen for authenticated viewers. */
export const WorkspacePicker = ({
  memberships,
  deactivatedSlug,
  restoredSlug,
}: Props) => {
  const t = useTranslation();
  const router = useRouter();
  const { logout, fetching: loggingOut } = useLogout();
  const { activeMemberships, closedOwnerMemberships } = useMemo(
    () => splitWorkspaceMemberships(memberships),
    [memberships],
  );
  const [selectedSlug, setSelectedSlug] = useState<string | null>(() =>
    getDefaultWorkspaceSlug({
      memberships,
      lastWorkspaceSlug: readLastWorkspaceSlug(),
    }),
  );

  useEffect(() => {
    setSelectedSlug((current) =>
      getDefaultWorkspaceSlug({
        memberships: activeMemberships,
        lastWorkspaceSlug: current ?? readLastWorkspaceSlug(),
      }),
    );
  }, [activeMemberships]);

  const selectedMembership =
    activeMemberships.find((m) => m.workspace.slug === selectedSlug) ?? null;

  const continueToWorkspace = () => {
    if (!selectedMembership) return;
    writeLastWorkspaceSlug(selectedMembership.workspace.slug, {
      deactivatedAt: selectedMembership.workspace.deactivatedAt,
    });
    router.history.push(
      routes.workspaceEvents(selectedMembership.workspace.slug),
    );
  };
  const deactivatedWorkspaceName = findWorkspaceName(
    memberships,
    deactivatedSlug,
  );
  const restoredWorkspaceName = findWorkspaceName(memberships, restoredSlug);

  return (
    <AuthCard dataRoute="workspaces" size="wide">
      <div className="flex flex-col">
        <h1 className="text-2xl font-semibold leading-heading tracking-display text-foreground sm:text-heading">
          {t("workspaces.picker.title")}
        </h1>
        <p className="mt-2 mb-5 text-sm leading-body text-text-3">
          {t("workspaces.picker.subtitle")}
        </p>

        {deactivatedWorkspaceName ? (
          <AlertMessage tone="success" role="status">
            {t("workspaces.successBanner.deactivated", {
              workspaceName: deactivatedWorkspaceName,
            })}
          </AlertMessage>
        ) : null}
        {restoredWorkspaceName ? (
          <AlertMessage tone="success" role="status">
            {t("workspaces.successBanner.restored", {
              workspaceName: restoredWorkspaceName,
            })}
          </AlertMessage>
        ) : null}

        {activeMemberships.length > 0 ? (
          <>
            <div
              role="radiogroup"
              aria-label={t("workspaces.picker.listLabel")}
              className="flex flex-col gap-2"
            >
              {activeMemberships.map((membership) => (
                <WorkspacePickerRow
                  key={membership.id}
                  membership={membership}
                  selected={membership.workspace.slug === selectedSlug}
                  onSelect={setSelectedSlug}
                />
              ))}
            </div>

            <Button
              type="button"
              variant="default"
              size="lg"
              disabled={!selectedMembership}
              className="mt-5 w-full overflow-hidden font-medium"
              onClick={continueToWorkspace}
            >
              <span className="min-w-0 truncate">
                {selectedMembership
                  ? t("workspaces.picker.continueTo", {
                      workspaceName: selectedMembership.workspace.name,
                    })
                  : t("workspaces.picker.continue")}
              </span>
              <ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
            </Button>
          </>
        ) : (
          <AlertMessage tone="warning" className="mb-0">
            {t("workspaces.picker.emptyBody")}
          </AlertMessage>
        )}

        {closedOwnerMemberships.length > 0 ? (
          <div className="mt-6">
            <h2 className="mb-2 text-xs font-semibold text-text-3 uppercase">
              {t("workspaces.picker.closedTitle")}
            </h2>
            <div className="flex flex-col gap-2">
              {closedOwnerMemberships.map((membership) => (
                <WorkspacePickerRow
                  key={membership.id}
                  membership={membership}
                  selected={false}
                  asRadio={false}
                  badgeLabel={t("workspaces.closed.statusBadge")}
                  trailingLabel={t("workspaces.closed.restore")}
                  onSelect={() => {
                    router.history.push(
                      routes.workspaceClosed(membership.workspace.slug),
                    );
                  }}
                />
              ))}
            </div>
          </div>
        ) : null}

        <AuthFooter className="flex items-center justify-between gap-3">
          <Link
            to="/workspaces/new"
            className="font-medium text-auth-link hover:text-auth-link-hover"
          >
            {t("workspaces.picker.createWorkspace")}
          </Link>
          <Button
            type="button"
            variant="link"
            size="sm"
            disabled={loggingOut}
            className="h-auto p-0 text-xs font-medium text-auth-link hover:text-auth-link-hover"
            onClick={() => void logout()}
          >
            {loggingOut
              ? t("workspaces.picker.signingOut")
              : t("workspaces.picker.signOut")}
          </Button>
        </AuthFooter>
      </div>
    </AuthCard>
  );
};

const findWorkspaceName = (
  memberships: readonly WorkspaceMembership[],
  slug: string | undefined,
): string | null => {
  if (!slug) return null;
  return (
    memberships.find((membership) => membership.workspace.slug === slug)
      ?.workspace.name ?? null
  );
};
