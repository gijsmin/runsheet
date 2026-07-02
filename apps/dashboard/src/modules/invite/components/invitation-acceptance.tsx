import { useTranslation } from "@runsheet/i18n";
import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { AppError, extractAppError, isAppError } from "@/lib/app-error";
import { routes } from "@/lib/routes";
import { writeLastWorkspaceSlug } from "@/lib/storage";
import { useAppBootstrap } from "@/modules/auth/api/use-app-bootstrap";
import { useLogout } from "@/modules/auth/api/use-logout";
import { AuthCard } from "@/modules/auth/components/auth-card";
import { useAcceptInvitation } from "@/modules/invite/api/use-accept-invitation";
import {
  type InvitationPreviewRecord,
  useInvitationByToken,
} from "@/modules/invite/api/use-invitation-by-token";
import {
  AcceptInvitationButton,
  MismatchAction,
  SignInToAcceptActions,
} from "@/modules/invite/components/invitation-acceptance/actions";
import {
  GenericInvitationErrorCard,
  UnavailableInvitationCard,
} from "@/modules/invite/components/invitation-acceptance/error-cards";
import { InvitationDetailsCard } from "@/modules/invite/components/invitation-details-card";
import { emailsMatch } from "@/modules/invite/lib/email";
import { PlanLimitUpgradePrompt } from "@/modules/workspaces/billing/components/plan-limit-upgrade-prompt";
import { parsePlanLimitError } from "@/modules/workspaces/billing/lib/plan-limit-error";

const UNAVAILABLE_CODES = new Set([
  "INVITATION_NOT_FOUND",
  "INVITATION_EXPIRED",
  "INVITATION_REVOKED",
  "INVITATION_ALREADY_ACCEPTED",
]);

/** Invitation preview and acceptance surface rendered by `/invite/:token`. */
export const InvitationAcceptance = ({ token }: { token: string }) => {
  const t = useTranslation();
  const router = useRouter();
  const { state } = useAppBootstrap();
  const { invitation, fetching, error, refetch } = useInvitationByToken(token);
  const { accept, fetching: accepting } = useAcceptInvitation();
  const { logout, fetching: loggingOut } = useLogout();
  const [acceptError, setAcceptError] = useState<AppError | null>(null);
  const viewer = state.status === "authenticated" ? state.me : null;
  const appError = acceptError ?? extractAppError(error);
  const hasUnavailableCode =
    appError?.code !== undefined && UNAVAILABLE_CODES.has(appError.code);

  const emailMismatchCard = (
    mismatchedInvitation: InvitationPreviewRecord,
    viewerEmail: string,
  ) => (
    <AuthCard dataRoute="invite" size="wide">
      <InvitationDetailsCard
        invitation={mismatchedInvitation}
        action={
          <MismatchAction
            invitationEmail={mismatchedInvitation.email}
            viewerEmail={viewerEmail}
            onSignOut={logout}
            fetching={loggingOut}
          />
        }
      />
    </AuthCard>
  );

  if (fetching && !invitation && !appError) {
    return (
      <AuthCard dataRoute="invite">
        <div className="flex items-center justify-center py-16">
          <Spinner className="text-muted-foreground" />
        </div>
      </AuthCard>
    );
  }

  if (appError && !hasUnavailableCode && appError.code !== "UNAUTHENTICATED") {
    const planLimitError = parsePlanLimitError(appError);
    if (planLimitError && invitation) {
      return (
        <AuthCard dataRoute="invite" size="wide">
          <InvitationDetailsCard
            invitation={invitation}
            action={
              <PlanLimitUpgradePrompt
                workspaceSlug={invitation.workspace.slug}
                info={planLimitError}
                className="mb-0"
              />
            }
          />
        </AuthCard>
      );
    }
    if (appError.code === "INVITATION_EMAIL_MISMATCH" && viewer && invitation) {
      return emailMismatchCard(invitation, viewer.email);
    }
    return <GenericInvitationErrorCard onRetry={refetch} />;
  }

  if (invitation?.status !== "PENDING" || hasUnavailableCode) {
    return <UnavailableInvitationCard />;
  }

  if (viewer && emailsMatch(viewer.email, invitation.email)) {
    return (
      <AuthCard dataRoute="invite" size="wide">
        <InvitationDetailsCard
          invitation={invitation}
          action={
            <AcceptInvitationButton
              accepting={accepting}
              onAccept={() => {
                setAcceptError(null);
                void accept(token)
                  .then((membership) => {
                    if (!membership) {
                      setAcceptError(
                        new AppError({
                          code: "UNKNOWN",
                          message: t("errors.generic"),
                        }),
                      );
                      refetch({ requestPolicy: "network-only" });
                      return;
                    }
                    const slug = membership.workspace.slug;
                    writeLastWorkspaceSlug(slug);
                    router.history.push(routes.workspaceEvents(slug));
                  })
                  .catch((error) => {
                    setAcceptError(
                      isAppError(error)
                        ? error
                        : new AppError({
                            code: "UNKNOWN",
                            message: t("errors.generic"),
                            cause: error,
                          }),
                    );
                    refetch({ requestPolicy: "network-only" });
                  });
              }}
            />
          }
        />
      </AuthCard>
    );
  }

  if (viewer) {
    return emailMismatchCard(invitation, viewer.email);
  }

  const invitePath = routes.invite(token);

  return (
    <AuthCard dataRoute="invite" size="wide">
      <InvitationDetailsCard
        invitation={invitation}
        action={<SignInToAcceptActions invitePath={invitePath} token={token} />}
      />
    </AuthCard>
  );
};
