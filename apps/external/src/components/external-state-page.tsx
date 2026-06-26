import { Clock, Hourglass, Link2Off, SearchX } from "lucide-react";
import type { ComponentType, ReactNode } from "react";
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
    Icon: Link2Off,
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
 * The Runsheet brand mark for the footer — a dark rounded tile with the white
 * "list" glyph (from `apps/web/public/logo/icon-canvas-black.svg`). Inlined as
 * an SVG (no asset pipeline) and marked decorative; the adjacent wordmark text
 * carries the meaning.
 */
const RunsheetMark = ({ className }: { className?: string }) => (
  <svg
    aria-hidden
    className={className}
    role="presentation"
    viewBox="0 0 28 28"
    xmlns="http://www.w3.org/2000/svg"
  >
    <rect fill="#18181b" height="28" rx="7" ry="7" width="28" />
    <path
      d="M6.84444,7.15556h0c.7732,0,1.4.6268,1.4,1.4v10.42222c0,.7732-.6268,1.4-1.4,1.4h0c-.7732,0-1.4-.6268-1.4-1.4v-10.42222c0-.7732.6268-1.4,1.4-1.4Z"
      fill="#fff"
    />
    <path
      d="M12.21111,7.15556h8.24444c.94502,0,1.71111.76609,1.71111,1.71111h0c0,.94502-.76609,1.71111-1.71111,1.71111h-8.24444c-.94502,0-1.71111-.76609-1.71111-1.71111h0c0-.94502.76609-1.71111,1.71111-1.71111Z"
      fill="#fff"
    />
    <path
      d="M12.21111,12.36667h5.52222c.94502,0,1.71111.76609,1.71111,1.71111h0c0,.94502-.76609,1.71111-1.71111,1.71111h-5.52222c-.94502,0-1.71111-.76609-1.71111-1.71111h0c0-.94502.76609-1.71111,1.71111-1.71111Z"
      fill="#fff"
    />
    <path
      d="M12.21111,17.57778h3.18889c.94502,0,1.71111.76609,1.71111,1.71111h0c0,.94502-.76609,1.71111-1.71111,1.71111h-3.18889c-.94502,0-1.71111-.76609-1.71111-1.71111h0c0-.94502.76609-1.71111,1.71111-1.71111Z"
      fill="#fff"
    />
  </svg>
);

/**
 * The accent icon tile that leads every external state screen — a rounded,
 * accent-tinted square holding a single decorative lucide icon. Exported so the
 * neutral landing page can lead with the same tile (e.g. a link glyph).
 */
export const ExternalStateIconTile = ({
  Icon,
}: {
  Icon: ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
}) => (
  <div
    aria-hidden
    className="flex size-[72px] items-center justify-center rounded-2xl border border-primary/20 bg-accent"
  >
    <Icon className="size-[30px] text-primary" aria-hidden />
  </div>
);

/** The branded footer wordmark used on every external state screen. */
const StateFooter = () => (
  <footer className="flex shrink-0 items-center justify-center gap-2 pb-8 text-sm">
    <RunsheetMark className="size-[18px]" />
    <span className="text-[#9a9aa3]">Powered by</span>
    <span className="font-semibold text-[#3f3f46]">Runsheet</span>
  </footer>
);

/**
 * Full-screen, centered layout shell shared by every external state screen — the
 * variant error pages, plus the neutral index notice and the briefing loading
 * screen. Light neutral page (`#f3f3f4`), no dashboard chrome / nav / account UI
 * / cards / shadows. The state group sits slightly above true centre; the
 * branded "Powered by Runsheet" wordmark is pinned near the bottom on tall
 * screens and follows the content on short ones.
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
  <main className="flex min-h-dvh flex-col items-center bg-[#f3f3f4] px-6 text-center">
    {/* Spacers bias the group slightly above true centre (≈38% from top). */}
    <div className="grow-[12]" />
    <div className="flex flex-col items-center">
      {media}
      {status ? (
        <p className="mt-6 font-mono text-[13px] font-medium uppercase tracking-wider text-primary">
          {status}
        </p>
      ) : null}
      <h1
        className={cn(
          "max-w-xl text-xl font-semibold leading-tight tracking-tight text-foreground md:text-[1.75rem]",
          status ? "mt-4" : media ? "mt-6" : undefined,
        )}
      >
        {title}
      </h1>
      {body ? (
        <p className="mt-4 max-w-md text-base leading-relaxed text-muted-foreground">
          {body}
        </p>
      ) : null}
    </div>
    <div className="grow-[13]" />
    <StateFooter />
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
      media={<ExternalStateIconTile Icon={Icon} />}
      status={status}
      title={title}
      body={description}
    />
  );
};
