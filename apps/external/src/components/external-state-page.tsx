import type { ReactNode } from "react";
import { PoweredByRunsheet } from "@/components/powered-by-runsheet";

/**
 * Full-screen, centered state / notice screen for any external surface (briefing
 * now; reserved `/a` `/f` `/o` later). Generic and presentational: callers pass
 * their own copy. Public-facing typography (larger than the operator app), with a
 * muted "Powered by Runsheet" footer. The optional `icon` leads the title (e.g. a
 * loading spinner).
 */
export const ExternalStatePage = ({
  title,
  body,
  icon,
}: {
  title: string;
  body?: string | undefined;
  icon?: ReactNode;
}) => (
  <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-background px-6 py-16 text-center text-foreground">
    {icon}
    <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
      {title}
    </h1>
    {body ? (
      <p className="max-w-md text-base text-muted-foreground md:text-lg">
        {body}
      </p>
    ) : null}
    <footer className="mt-6 text-sm text-muted-foreground">
      <PoweredByRunsheet />
    </footer>
  </div>
);
