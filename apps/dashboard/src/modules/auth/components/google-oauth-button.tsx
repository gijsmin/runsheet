import { useTranslation } from "@runsheet/i18n";
import { buttonVariants } from "@runsheet/ui/components/ui/button";
import { cn } from "@runsheet/ui/lib/utils";
import { GlobeIcon } from "lucide-react";
import {
  buildGoogleOAuthStartUrl,
  type GoogleOAuthStartIntent,
} from "@/modules/auth/lib/google-oauth-url";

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
      <GlobeIcon data-icon="inline-start" aria-hidden="true" />
      {label ?? t("auth.google.continue")}
    </a>
  );
};
