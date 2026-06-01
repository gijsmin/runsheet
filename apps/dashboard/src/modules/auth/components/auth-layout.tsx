import { useTranslation } from "@runsheet/i18n";
import type { ReactNode } from "react";
import { AuthLegalLinks } from "@/modules/auth/components/auth-legal-links";
import { RunsheetMark } from "@/modules/auth/components/runsheet-mark";

/** Layout for auth and invite routes: brand row, centered card, and legal footer. */
export const AuthLayout = ({ children }: { children: ReactNode }) => {
  const t = useTranslation();
  return (
    <main className="relative flex min-h-svh flex-col bg-background bg-auth-page">
      <div className="flex items-center gap-2.5 px-6 pt-6 sm:absolute sm:top-8 sm:left-8 sm:px-0 sm:pt-0">
        <RunsheetMark size="sm" />
        <span className="text-sm font-semibold tracking-tight text-foreground">
          {t("app.title")}
        </span>
      </div>

      <div className="flex flex-1 items-center justify-center px-6 py-10 sm:py-20">
        {children}
      </div>

      <AuthLegalLinks className="px-6 py-6 sm:absolute sm:bottom-6 sm:left-8 sm:py-0" />
    </main>
  );
};
