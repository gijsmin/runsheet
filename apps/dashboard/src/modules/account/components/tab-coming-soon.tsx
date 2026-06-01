import { useTranslation } from "@runsheet/i18n";
import { EmptyStateCard } from "@runsheet/ui/components/feedback/empty-state-card";
import type { AccountTab } from "@/modules/account/lib/account-dialog-search";

type ComingSoonKind = Exclude<
  AccountTab,
  "profile" | "password" | "sessions" | "notifications"
>;

const SUBTITLE_KEYS = {
  google: "account.tabs.google.subtitle",
} as const;

const LABEL_KEYS = {
  google: "account.tabs.google.label",
} as const;

/**
 * Shared placeholder panel for not-yet-implemented account tabs.
 */
export const TabComingSoon = ({ kind }: { kind: ComingSoonKind }) => {
  const t = useTranslation();
  const headingId = `account-${kind}-heading`;
  return (
    <section
      aria-labelledby={headingId}
      className="mx-auto max-w-[540px] space-y-6 p-6"
    >
      <header className="space-y-1">
        <h2 id={headingId} className="text-xl font-semibold tracking-tight">
          {t(LABEL_KEYS[kind])}
        </h2>
        <p className="text-sm text-muted-foreground">
          {t(SUBTITLE_KEYS[kind])}
        </p>
      </header>
      <EmptyStateCard
        variant="muted"
        size="default"
        title={t("account.placeholders.comingSoon.title")}
        description={t("account.placeholders.comingSoon.body")}
      />
    </section>
  );
};
