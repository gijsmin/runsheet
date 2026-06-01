import type { ReactNode } from "react";
import { type Client, Provider as UrqlProvider } from "urql";
import { urqlClient } from "@/lib/urql-client";

// i18n is synchronous (no React Context); theme is Tailwind-class-driven.
// Future providers (e.g. router-aware analytics) compose inside this tree.

/** Composes app-wide React context providers. */
export const Providers = ({
  children,
  client = urqlClient,
}: {
  children: ReactNode;
  client?: Client;
}) => <UrqlProvider value={client}>{children}</UrqlProvider>;
