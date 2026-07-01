import { Clock, Hourglass, Link2Off, SearchX } from "lucide-react";
import type { ComponentType, ReactNode } from "react";
import { PoweredByRunsheet } from "@/components/powered-by-runsheet";
import { cn } from "@/lib/cn";

export type ExternalStateVariant =
  | "unavailable"
  | "not_published"
  | "rate_limited"
  | "not_found";

type ExternalStateCopy = {
  status: string;
  title: string;
  description: string;
  Icon: ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
};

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

const StateFooter = () => (
  <footer className="flex shrink-0 items-center justify-center pb-8 text-sm text-[#9a9aa3] [&_b]:text-[#3f3f46]">
    <PoweredByRunsheet />
  </footer>
);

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
