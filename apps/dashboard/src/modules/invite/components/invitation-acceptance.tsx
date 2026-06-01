import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { Button } from "@runsheet/ui/components/ui/button";
import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { Link, useRouter } from "@tanstack/react-router";
import { ArrowRightIcon, RefreshCwIcon, TriangleAlertIcon } from "lucide-react";
import { useState } from "react";
import { ButtonLink } from "@/components/routing/button-link";
import { AppError, extractAppError, isAppError } from "@/lib/app-error";
import { routes } from "@/lib/routes";
import { writeLastWorkspaceSlug } from "@/lib/storage";
import { useAppBootstrap } from "@/modules/auth/api/use-app-bootstrap";
import { useLogout } from "@/modules/auth/api/use-logout";
import { AuthCard } from "@/modules/auth/components/auth-card";
import { AuthFooter } from "@/modules/auth/components/auth-footer";
import { FormDivider } from "@/modules/auth/components/form-divider";
import { GoogleOAuthButton } from "@/modules/auth/components/google-oauth-button";
import { StatusFeedbackCard } from "@/modules/auth/components/status-feedback-card";
import { useAcceptInvitation } from "@/modules/invite/api/use-accept-invitation";
import { useInvitationByToken } from "@/modules/invite/api/use-invitation-by-token";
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
      return (
        <AuthCard dataRoute="invite" size="wide">
          <InvitationDetailsCard
            invitation={invitation}
            action={
              <MismatchAction
                invitationEmail={invitation.email}
                viewerEmail={viewer.email}
                onSignOut={logout}
                fetching={loggingOut}
              />
            }
          />
        </AuthCard>
      );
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
            <Button
              type="button"
              size="lg"
              disabled={accepting}
              className="w-full"
              onClick={async () => {
                setAcceptError(null);
                try {
                  const membership = await accept(token);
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
                } catch (error) {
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
                  return;
                }
              }}
            >
              {accepting ? (
                <>
                  <Spinner data-icon="inline-start" />
                  {t("auth.invitations.preview.accepting")}
                </>
              ) : (
                <>
                  {t("auth.invitations.preview.accept")}
                  <ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
                </>
              )}
            </Button>
          }
        />
      </AuthCard>
    );
  }

  if (viewer) {
    return (
      <AuthCard dataRoute="invite" size="wide">
        <InvitationDetailsCard
          invitation={invitation}
          action={
            <MismatchAction
              invitationEmail={invitation.email}
              viewerEmail={viewer.email}
              onSignOut={logout}
              fetching={loggingOut}
            />
          }
        />
      </AuthCard>
    );
  }

  const invitePath = routes.invite(token);

  return (
    <AuthCard dataRoute="invite" size="wide">
      <InvitationDetailsCard
        invitation={invitation}
        action={
          <div className="flex flex-col">
            <ButtonLink
              to="/login"
              search={{ next: invitePath }}
              className="w-full"
            >
              {t("auth.invitations.preview.signIn")}
            </ButtonLink>
            <FormDivider label={t("auth.or")} />
            <GoogleOAuthButton
              intent="invitation_accept"
              next={invitePath}
              invitationToken={token}
              className="w-full"
              label={t("auth.invitations.google.continue")}
            />
            <AuthFooter className="text-center">
              {t("auth.invitations.preview.noAccount")}{" "}
              <Link
                to="/register"
                search={{ next: invitePath }}
                className="font-medium text-auth-link hover:text-auth-link-hover"
              >
                {t("auth.invitations.preview.createAccount")}
              </Link>
            </AuthFooter>
          </div>
        }
      />
    </AuthCard>
  );
};

const UnavailableInvitationCard = () => {
  const t = useTranslation();
  return (
    <AuthCard dataRoute="invite-unavailable">
      <StatusFeedbackCard
        alert
        icon={<TriangleAlertIcon className="size-6" />}
        tone="danger"
        title={t("auth.invitations.unavailable.title")}
        body={t("auth.invitations.unavailable.body")}
        primaryCta={{
          label: t("auth.invitations.unavailable.cta"),
          to: "/login",
        }}
      />
    </AuthCard>
  );
};

const GenericInvitationErrorCard = ({ onRetry }: { onRetry: () => void }) => {
  const t = useTranslation();
  return (
    <AuthCard dataRoute="invite-error">
      <StatusFeedbackCard
        alert
        icon={<RefreshCwIcon className="size-6" />}
        tone="danger"
        title={t("auth.invitations.generic.title")}
        body={t("auth.invitations.generic.body")}
        primaryCta={{
          label: t("auth.invitations.generic.retry"),
          onClick: onRetry,
        }}
      />
    </AuthCard>
  );
};

const MismatchAction = ({
  invitationEmail,
  viewerEmail,
  onSignOut,
  fetching,
}: {
  invitationEmail: string;
  viewerEmail: string;
  onSignOut: () => void;
  fetching: boolean;
}) => {
  const t = useTranslation();
  return (
    <div className="flex flex-col gap-3">
      <AlertMessage tone="warning">
        {t("auth.invitations.mismatch.body", {
          invitationEmail,
          viewerEmail,
        })}
      </AlertMessage>
      <Button
        type="button"
        variant="outline"
        size="lg"
        disabled={fetching}
        onClick={onSignOut}
        className="w-full"
      >
        {t("auth.invitations.mismatch.signOut")}
      </Button>
    </div>
  );
};
