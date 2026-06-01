import type { ReactNode } from "react";

type GuestlistDetailSectionProps = {
  title: string;
  description?: string;
  children: ReactNode;
};

/** Groups related guestlist detail form controls. */
export const GuestlistDetailSection = ({
  title,
  description,
  children,
}: GuestlistDetailSectionProps) => (
  <section className="space-y-3">
    <div>
      <h3 className="font-semibold text-foreground text-xs uppercase tracking-wide">
        {title}
      </h3>
      {description ? (
        <p className="mt-1 text-text-3 text-xs">{description}</p>
      ) : null}
    </div>
    {children}
  </section>
);
