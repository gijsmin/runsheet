import { Button } from "@runsheet/ui/components/ui/button";
import { ArrowLeftIcon } from "lucide-react";
import type { ReactNode } from "react";

/**
 * Loading + empty states for the full-page attendee detail. They reuse the
 * embedded frame (rounded card on the `bg-sb-bg` canvas) so they sit correctly
 * beside the real event sidebar while the record resolves or when it is missing.
 * Deliberately lightweight — not a pixel replica of the loaded page.
 */

const Frame = ({ children }: { children: ReactNode }) => (
  <div className="flex h-full min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden overscroll-none bg-sb-bg p-3 text-foreground max-lg:h-auto max-lg:min-h-screen max-lg:overflow-visible max-lg:overscroll-auto max-lg:p-0">
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden overscroll-none rounded-xl border border-border-2 bg-muted max-lg:overflow-visible max-lg:overscroll-auto max-lg:rounded-none max-lg:border-0">
      {children}
    </div>
  </div>
);

const BackChip = ({
  backLabel,
  onBack,
}: {
  backLabel: string;
  onBack?: (() => void) | undefined;
}) => (
  <Button
    type="button"
    onClick={onBack}
    variant="outline"
    size="xs"
    className="h-7 rounded-full bg-card pr-3 pl-2 font-medium text-foreground text-xxs"
  >
    <ArrowLeftIcon className="size-3.5 text-text-3" aria-hidden="true" />
    {backLabel}
  </Button>
);

const Pulse = ({ className }: { className: string }) => (
  <div className={`animate-pulse rounded-md bg-surface-3 ${className}`} />
);

/** Muted skeleton shown while the attendee record resolves. */
export const AttendeeDetailSkeleton = ({
  backLabel,
}: {
  backLabel: string;
}) => (
  <Frame>
    <div className="flex items-center gap-2 border-border-1 border-b bg-muted px-4 py-2">
      <Pulse className="h-7 w-28 rounded-full" />
      <div className="flex-1" />
      <Pulse className="h-6 w-28" />
    </div>
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-muted max-lg:overflow-visible max-lg:overscroll-auto">
      <div className="mx-auto max-w-280 px-8 pt-6.5 pb-22.5 max-lg:px-4 max-lg:pt-5">
        <span className="sr-only">Loading {backLabel}</span>
        <Pulse className="h-7 w-56" />
        <Pulse className="mt-3 h-4 w-40" />
        <div className="mt-7 grid grid-cols-[minmax(0,1fr)_300px] items-start gap-6 max-xl:grid-cols-1">
          <div className="flex flex-col gap-3">
            {[0, 1, 2, 3, 4, 5].map((row) => (
              <Pulse key={row} className="h-9 w-full" />
            ))}
          </div>
          <div className="flex flex-col gap-3">
            {[0, 1, 2].map((row) => (
              <Pulse key={row} className="h-16 w-full" />
            ))}
          </div>
        </div>
      </div>
    </div>
  </Frame>
);

/** Small centered message for not-found / error / access-limited states. */
export const AttendeeDetailMessage = ({
  title,
  description,
  backLabel,
  onBack,
}: {
  title: string;
  description: string;
  backLabel: string;
  onBack?: (() => void) | undefined;
}) => (
  <Frame>
    <div className="flex items-center gap-2 border-border-1 border-b bg-muted px-4 py-2">
      <BackChip backLabel={backLabel} onBack={onBack} />
    </div>
    <div className="grid min-h-0 flex-1 place-items-center bg-muted p-8 text-center">
      <div className="max-w-sm">
        <h2 className="font-semibold text-base text-foreground">{title}</h2>
        <p className="mt-1.5 text-sm text-text-3">{description}</p>
      </div>
    </div>
  </Frame>
);
