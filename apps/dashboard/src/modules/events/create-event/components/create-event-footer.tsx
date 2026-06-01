import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { Button } from "@runsheet/ui/components/ui/button";
import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { cn } from "@runsheet/ui/lib/utils";
import { ArrowRightIcon } from "lucide-react";
import type { CreateEventReadiness } from "../types";

type CreateEventFooterProps = {
  readiness: CreateEventReadiness;
  canSubmit: boolean;
  fetching: boolean;
  submitError: string | null;
  onSubmit: () => void;
};

const dotClass = (readiness: CreateEventReadiness) => {
  if (readiness === "validation") {
    return "bg-status-red-fg ring-2 ring-status-red-fg/15";
  }
  if (readiness === "ready" || readiness === "items") {
    return "bg-status-green-fg ring-2 ring-status-green-fg/15";
  }
  return "bg-text-4";
};

/** Bottom action footer: inline-bordered on desktop, sticky on mobile. */
export const CreateEventFooter = ({
  readiness,
  canSubmit,
  fetching,
  submitError,
  onSubmit,
}: CreateEventFooterProps) => {
  const t = useTranslation();
  const desktopCopy = t(`events.create.readiness.desktop.${readiness}`);
  const mobileCopy = t(`events.create.readiness.mobile.${readiness}`);

  return (
    <>
      {/* Desktop footer */}
      <section className="hidden md:block">
        <div className="mt-10 flex flex-wrap items-center gap-3 border-t border-border-1 px-0.5 pt-4 pb-2">
          <span className="inline-flex items-center gap-2 text-xs text-text-2">
            <span className={cn("size-2 rounded-full", dotClass(readiness))} />
            {submitError ? (
              <AlertMessage tone="error" size="sm">
                {submitError}
              </AlertMessage>
            ) : (
              desktopCopy
            )}
          </span>
          <span className="flex-1" />
          <Button
            type="button"
            disabled={!canSubmit || fetching}
            onClick={onSubmit}
          >
            {fetching ? <Spinner aria-hidden="true" /> : null}
            {t("events.create.submit")}
            <ArrowRightIcon aria-hidden="true" />
          </Button>
        </div>
      </section>

      {/* Mobile sticky footbar */}
      <div
        role="region"
        aria-label={t("events.create.submit")}
        className="md:hidden sticky bottom-0 left-0 right-0 z-30 -mx-4 mt-8 border-t border-border-2 bg-background/95 backdrop-blur supports-[padding:max(0px)]:pb-[env(safe-area-inset-bottom)]"
      >
        <div className="px-4 pt-3 text-xs text-text-3 flex items-center gap-2">
          <span className={cn("size-2 rounded-full", dotClass(readiness))} />
          {submitError ?? mobileCopy}
        </div>
        <div className="px-4 pb-3 pt-2 flex items-center gap-2">
          <Button
            type="button"
            className="h-11 flex-1 text-sm"
            disabled={!canSubmit || fetching}
            onClick={onSubmit}
          >
            {fetching ? <Spinner aria-hidden="true" /> : null}
            {t("events.create.submit")}
          </Button>
        </div>
      </div>
    </>
  );
};
