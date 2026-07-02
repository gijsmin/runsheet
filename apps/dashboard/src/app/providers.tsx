import type { ReactNode } from "react";
import { type Client, Provider as UrqlProvider } from "urql";

// i18n is synchronous (no React Context); theme is Tailwind-class-driven.

/** Composes app-wide React context providers. */
export const Providers = ({
  children,
  client,
}: {
  children: ReactNode;
  client: Client;
}) => <UrqlProvider value={client}>{children}</UrqlProvider>;
