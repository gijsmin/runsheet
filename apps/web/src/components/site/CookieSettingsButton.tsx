import { buttonVariants } from "@runsheet/ui/components/ui/button";
import { clearCookieConsent } from "@/lib/cookie-consent";

export function CookieSettingsButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      className={buttonVariants({
        variant: "link",
        size: "sm",
        className:
          "h-auto p-0 font-mono text-[12.5px] font-medium tracking-[0.02em] text-text-2 hover:text-foreground",
      })}
      onClick={() => {
        clearCookieConsent();
        window.location.reload();
      }}
    >
      {label}
    </button>
  );
}
