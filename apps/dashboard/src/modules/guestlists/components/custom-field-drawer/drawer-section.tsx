import type { ReactNode } from "react";

type DrawerSectionProps = {
  title: string;
  children: ReactNode;
};

/** Groups related controls inside the custom-field drawer. */
export const DrawerSection = ({ title, children }: DrawerSectionProps) => (
  <section className="space-y-3">
    <h3 className="text-sm font-medium text-foreground">{title}</h3>
    {children}
  </section>
);
