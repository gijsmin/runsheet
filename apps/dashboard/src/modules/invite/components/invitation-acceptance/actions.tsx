import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { Button } from "@runsheet/ui/components/ui/button";
import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { Link } from "@tanstack/react-router";
import { ArrowRightIcon } from "lucide-react";
import { ButtonLink } from "@/components/routing/button-link";
import { AuthFooter } from "@/modules/auth/components/auth-footer";
import { FormDivider } from "@/modules/auth/components/form-divider";
import { GoogleOAuthButton } from "@/modules/auth/components/google-oauth-button";

export const AcceptInvitationButton = ({
  accepting,
  onAccept,
}: {
  accepting: boolean;
  onAccept: () => void;
}) => {
  const t = useTranslation();
  return (
    <Button
      type="button"
      size="lg"
      disabled={accepting}
      className="w-full"
      onClick={onAccept}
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
  );
};

export const SignInToAcceptActions = ({
  invitePath,
  token,
}: {
  invitePath: string;
  token: string;
}) => {
  const t = useTranslation();
  return (
    <div className="flex flex-col">
      <ButtonLink to="/login" search={{ next: invitePath }} className="w-full">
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
  );
};

export const MismatchAction = ({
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
