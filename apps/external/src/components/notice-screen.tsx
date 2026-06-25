import type { ReactNode } from "react";

/**
 * Centered, chrome-free message screen used for the non-`ok` briefing states
 * and the bare index. Mobile-first; neutral surface (the resolved briefing
 * brings its own themed surface from the template style config).
 */
export const NoticeScreen = ({
  title,
  body,
  icon,
}: {
  title: string;
  body?: string;
  icon?: ReactNode;
}) => (
  <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-background px-6 py-16 text-center text-foreground">
    {icon}
    <h1 className="text-lg font-semibold">{title}</h1>
    {body ? (
      <p className="max-w-sm text-sm text-muted-foreground">{body}</p>
    ) : null}
  </div>
);
