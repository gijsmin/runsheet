import { useTranslation } from "@runsheet/i18n";
import { cn } from "@runsheet/ui/lib/utils";

/** Bottom-left Privacy / Terms / Security links for auth layouts. */
export const AuthLegalLinks = ({ className }: { className?: string }) => {
  const t = useTranslation();
  return (
    <ul
      className={cn(
        "flex items-center justify-center gap-4 text-xs text-muted-foreground sm:justify-start",
        className,
      )}
    >
      <li>
        <span>{t("auth.footer.privacy")}</span>
      </li>
      <li>
        <span>{t("auth.footer.terms")}</span>
      </li>
      <li>
        <span>{t("auth.footer.security")}</span>
      </li>
    </ul>
  );
};
