import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { Button, buttonVariants } from "@runsheet/ui/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@runsheet/ui/components/ui/dialog";
import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { cn } from "@runsheet/ui/lib/utils";
import { GlobeIcon, Link2OffIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { coerceAppError } from "@/lib/app-error";
import { useDisconnectGoogleIdentity } from "@/modules/account/api/use-disconnect-google-identity";
import { useViewer } from "@/modules/account/api/use-viewer";
import { mapGoogleDisconnectError } from "@/modules/account/lib/google-disconnect-error-map";
import { buildGoogleOAuthStartUrl } from "@/modules/auth/lib/google-oauth-url";

export const GoogleTab = () => {
  const t = useTranslation();
  const { viewer } = useViewer();
  const { disconnectGoogleIdentity, fetching } = useDisconnectGoogleIdentity();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [errorKey, setErrorKey] = useState<TranslationKey | null>(null);
  const identity = viewer?.googleIdentity ?? null;
  const hasEmailDivergence =
    identity != null &&
    viewer != null &&
    identity.email.toLowerCase() !== viewer.email.toLowerCase();

  const onDisconnect = async () => {
    setErrorKey(null);
    try {
      await disconnectGoogleIdentity();
      setConfirmOpen(false);
      toast.success(t("account.google.disconnectSuccess"));
    } catch (error) {
      setErrorKey(mapGoogleDisconnectError(coerceAppError(error)));
    }
  };

  return (
    <section
      aria-labelledby="account-google-heading"
      className="space-y-5 px-7 py-6"
    >
      <header className="space-y-1">
        <h2
          id="account-google-heading"
          className="text-heading font-semibold leading-7 tracking-tight text-foreground"
        >
          {t("account.tabs.google.label")}
        </h2>
        <p className="text-xs leading-5 text-text-3">
          {t("account.tabs.google.subtitle")}
        </p>
      </header>

      <div className="max-w-[540px] rounded-lg border border-border-1 bg-surface-1 p-4">
        <div className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted text-text-2">
            <GlobeIcon className="size-4" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-foreground">
              {identity
                ? t("account.google.connectedTitle")
                : t("account.google.disconnectedTitle")}
            </p>
            <p className="mt-1 text-xs leading-5 text-text-3">
              {identity
                ? t("account.google.connectedBody", {
                    email: identity.email,
                    linkedAt: new Date(identity.linkedAt).toLocaleString(),
                  })
                : t("account.google.disconnectedBody")}
            </p>
          </div>
        </div>

        {hasEmailDivergence && viewer ? (
          <AlertMessage tone="warning" className="mt-4">
            {t("account.google.emailDivergence.notice", {
              googleEmail: identity?.email ?? "",
              accountEmail: viewer.email,
            })}
          </AlertMessage>
        ) : null}

        {errorKey ? (
          <AlertMessage tone="error" className="mt-4">
            {t(errorKey)}
          </AlertMessage>
        ) : null}

        <div className="mt-4 flex flex-wrap gap-2">
          {identity ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmOpen(true)}
            >
              <Link2OffIcon data-icon="inline-start" aria-hidden="true" />
              {t("account.google.disconnect")}
            </Button>
          ) : (
            <a
              href={buildGoogleOAuthStartUrl({ intent: "link" })}
              className={cn(buttonVariants({ variant: "outline" }))}
            >
              <GlobeIcon data-icon="inline-start" aria-hidden="true" />
              {t("account.google.connect")}
            </a>
          )}
        </div>
      </div>

      <Dialog
        open={confirmOpen}
        onOpenChange={(next) => {
          if (!next && !fetching) setConfirmOpen(false);
        }}
      >
        <DialogContent
          showCloseButton={false}
          className="gap-5 p-5 sm:max-w-md"
        >
          <DialogHeader className="gap-1.5">
            <DialogTitle className="text-sm leading-5 font-semibold">
              {t("account.google.confirm.title")}
            </DialogTitle>
            <DialogDescription className="text-xs leading-5 text-text-2">
              {t("account.google.confirm.body")}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 border-t border-border-1 pt-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={fetching}
              onClick={() => setConfirmOpen(false)}
            >
              {t("common.cancel")}
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={fetching}
              onClick={onDisconnect}
            >
              {fetching ? <Spinner data-icon="inline-start" /> : null}
              {t("account.google.confirm.confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
};
