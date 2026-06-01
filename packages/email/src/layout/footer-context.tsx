import React, { createContext, type ReactNode, useContext } from "react";

export type EmailFooterLinks = {
  managePreferencesUrl?: string;
  unsubscribeUrl?: string;
};

const EmailFooterLinksContext = createContext<EmailFooterLinks>({});

/** Provides render-time footer links without adding them to template payload schemas. */
export const EmailFooterLinksProvider = ({
  value,
  children,
}: {
  value: EmailFooterLinks;
  children?: ReactNode;
}): React.ReactElement => (
  <EmailFooterLinksContext.Provider value={value}>
    {children}
  </EmailFooterLinksContext.Provider>
);

/** Reads render-time email footer links for shared layout components. */
export const useEmailFooterLinks = (): EmailFooterLinks =>
  useContext(EmailFooterLinksContext);
