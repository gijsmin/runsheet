import { useTranslation } from "@runsheet/i18n";
import { buttonVariants } from "@runsheet/ui/components/ui/button";
import { cn } from "@runsheet/ui/lib/utils";
import {
  buildGoogleOAuthStartUrl,
  type GoogleOAuthStartIntent,
} from "@/modules/auth/lib/google-oauth-url";

const GoogleIcon = () => (
  <svg
    data-icon="inline-start"
    aria-hidden="true"
    viewBox="0 0 18 18"
    className="size-4"
  >
    <path
      fill="#4285F4"
      d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62Z"
    />
    <path
      fill="#34A853"
      d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.35 0-4.34-1.58-5.05-3.72H.94v2.33A9 9 0 0 0 9 18Z"
    />
    <path
      fill="#FBBC05"
      d="M3.95 10.7a5.4 5.4 0 0 1 0-3.4V4.97H.94a9 9 0 0 0 0 8.06l3.01-2.33Z"
    />
    <path
      fill="#EA4335"
      d="M9 3.58c1.32 0 2.5.46 3.44 1.35l2.58-2.58A8.65 8.65 0 0 0 9 0 9 9 0 0 0 .94 4.97L3.95 7.3C4.66 5.16 6.65 3.58 9 3.58Z"
    />
  </svg>
);

export const GoogleOAuthButton = ({
  intent,
  next,
  invitationToken,
  label,
  className,
}: {
  intent: GoogleOAuthStartIntent;
  next?: string | null | undefined;
  invitationToken?: string | null | undefined;
  label?: string | undefined;
  className?: string | undefined;
}) => {
  const t = useTranslation();
  return (
    <a
      href={buildGoogleOAuthStartUrl({ intent, next, invitationToken })}
      className={cn(
        buttonVariants({ variant: "outline", size: "lg" }),
        className,
      )}
    >
      <GoogleIcon />
      {label ?? t("auth.google.continue")}
    </a>
  );
};
