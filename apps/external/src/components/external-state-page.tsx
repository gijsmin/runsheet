import { Clock, Hourglass, SearchX, Unlink2 } from "lucide-react";
import type { ComponentType, ReactNode } from "react";
import { PoweredByRunsheet } from "@/components/powered-by-runsheet";
import { cn } from "@/lib/cn";

/**
 * The reusable external public-link state variants. All copy is intentionally
 * generic on the `unavailable` side — a bad key, a gated attendee and a missing
 * event must all read the same (no enumeration signal). `not_published` is the
 * friendlier "the organiser hasn't shared this yet" case; `rate_limited` maps
 * from HTTP 429; `not_found` is the unknown-route / 404 fallback.
 */
export type ExternalStateVariant =
  | "unavailable"
  | "not_published"
  | "rate_limited"
  | "not_found";

type ExternalStateCopy = {
  /** Uppercase accent eyebrow above the title (e.g. "LINK UNAVAILABLE"). */
  status: string;
  title: string;
  description: string;
  /** Decorative, variant-specific icon (rendered inside the accent tile). */
  Icon: ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
};

/**
 * Variant → status / title / description / icon. Exported so the copy can be
 * asserted in node-env tests without rendering (the external app has no jsdom).
 * Copy and punctuation (curly apostrophes) match the design source of truth in
 * `docs/designs/external/errors/`.
 */
export const EXTERNAL_STATE_COPY: Record<
  ExternalStateVariant,
  ExternalStateCopy
> = {
  unavailable: {
    status: "LINK UNAVAILABLE",
    title: "We couldn’t open this page.",
    description:
      "The link may be incorrect or no longer valid. Check the address, or contact the organiser.",
    Icon: Unlink2,
  },
  not_published: {
    status: "NOT PUBLISHED",
    title: "This briefing isn’t available yet.",
    description:
      "The organiser has not published this briefing yet. Please check back later.",
    Icon: Clock,
  },
  rate_limited: {
    status: "TOO MANY REQUESTS",
    title: "Please try again in a moment.",
    description:
      "Too many attempts were made in a short time. Wait a moment, then open the link again.",
    Icon: Hourglass,
  },
  not_found: {
    status: "ERROR 404",
    title: "We couldn’t find that page.",
    description: "Check the address, or contact the organiser.",
    Icon: SearchX,
  },
};

/**
 * Full-screen, centered layout shell shared by every external state screen — the
 * variant error pages, plus the neutral index notice and the briefing loading
 * screen. Light neutral page, no dashboard chrome / nav / account UI / cards /
 * shadows. The state group sits slightly above true centre (it grows from the
 * top of the `flex-1` region); the muted "Powered by Runsheet" wordmark is
 * pinned near the bottom on tall screens and follows the content on short ones.
 */
export const ExternalStateScreen = ({
  media,
  status,
  title,
  body,
}: {
  media?: ReactNode;
  status?: string;
  title: string;
  body?: string;
}) => (
  <main className="flex min-h-dvh flex-col items-center bg-[#f3f3f4] px-6 text-center text-foreground">
    <div className="flex flex-1 flex-col items-center justify-center pt-16 pb-10">
      {media}
      {status ? (
        <p className="mt-5 text-xs font-semibold uppercase tracking-wider text-primary md:mt-6 md:text-[13px]">
          {status}
        </p>
      ) : null}
      <h1
        className={cn(
          "max-w-2xl text-3xl font-semibold leading-tight tracking-tight text-foreground md:text-4xl",
          status ? "mt-4" : media ? "mt-6" : undefined,
        )}
      >
        {title}
      </h1>
      {body ? (
        <p className="mt-4 max-w-lg text-base leading-relaxed text-muted-foreground md:text-lg">
          {body}
        </p>
      ) : null}
    </div>
    <footer className="shrink-0 pb-10 text-sm text-muted-foreground">
      <PoweredByRunsheet />
    </footer>
  </main>
);

/**
 * Reusable external public-link state page. Owns the icon tile, status eyebrow,
 * title, description and footer for each {@link ExternalStateVariant}. Callers
 * only pick the variant; the copy lives in {@link EXTERNAL_STATE_COPY}. The icon
 * and its tile are decorative (`aria-hidden`) — the title/status carry meaning,
 * so the state is never conveyed by colour or icon alone.
 */
export const ExternalStatePage = ({
  variant,
}: {
  variant: ExternalStateVariant;
}) => {
  const { status, title, description, Icon } = EXTERNAL_STATE_COPY[variant];
  return (
    <ExternalStateScreen
      media={
        <div
          aria-hidden
          className="flex size-16 items-center justify-center rounded-2xl border border-primary/15 bg-primary/10 md:size-[72px]"
        >
          <Icon className="size-7 text-primary md:size-8" aria-hidden />
        </div>
      }
      status={status}
      title={title}
      body={description}
    />
  );
};
