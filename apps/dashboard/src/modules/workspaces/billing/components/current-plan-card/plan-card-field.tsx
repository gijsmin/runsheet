import type { ReactNode } from "react";

export const PlanCardField = ({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) => (
  <div className="flex flex-col gap-1">
    <dt className="text-xs font-semibold uppercase tracking-wide text-text-3">
      {label}
    </dt>
    <dd className="text-sm leading-5 text-text-1 md:whitespace-nowrap">
      {children}
    </dd>
  </div>
);
