import { useTranslation } from "@runsheet/i18n";
import { SeededAvatar } from "@runsheet/ui/components/data-display/seeded-avatar";
import { WorkspaceCloseButton } from "@runsheet/ui/components/layout/workspace-topbar";
import { ChevronLeftIcon } from "lucide-react";
import type { ReactNode } from "react";

/** Member/invitation detail-pane header with avatar, title, status badge, meta
 *  strip, and a `WorkspaceCloseButton`. Rendered inside a `WorkspaceSide` /
 *  `WorkspaceMain` detail pane (not a Sheet), so it owns its own close affordance. */
export const MemberDrawerHeader = ({
  title,
  suffix,
  email,
  avatarSeed,
  avatarImageUrl,
  status,
  meta,
  onClose,
}: {
  title: string;
  suffix?: string | undefined;
  email?: string | undefined;
  avatarSeed: string;
  avatarImageUrl?: string | null | undefined;
  status: ReactNode;
  meta: readonly string[];
  onClose: () => void;
}) => {
  const t = useTranslation();

  return (
    <div className="shrink-0">
      <div className="flex h-11 items-center border-border-1 border-b bg-canvas px-3 lg:hidden">
        <button
          type="button"
          onClick={onClose}
          className="flex items-center gap-1 rounded-md px-2 py-1.5 font-medium text-sm text-text-2 transition-colors hover:bg-surface-2 hover:text-foreground"
        >
          <ChevronLeftIcon className="-ml-1 size-4" aria-hidden="true" />
          {t("members.drawer.back")}
        </button>
      </div>
      <div className="relative border-border-1 border-b px-5 py-3 pr-14">
        <div className="flex min-w-0 items-start gap-3">
          <SeededAvatar
            name={title}
            seed={avatarSeed}
            imageUrl={avatarImageUrl}
            size="lg"
            className="size-9"
          />
          <div className="min-w-0 flex-1">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <h2 className="min-w-0 truncate font-semibold text-sm leading-5">
                {title}
                {suffix ? (
                  <span className="ml-1 font-normal text-text-3">{suffix}</span>
                ) : null}
              </h2>
              {status}
            </div>
            {email ? (
              <div className="mt-0.5 truncate text-xs text-text-3">{email}</div>
            ) : null}
            {meta.length > 0 ? (
              <div className="mt-1 flex min-w-0 flex-wrap items-center gap-1.5 text-or text-text-3">
                {meta.map((item, index) => (
                  <span
                    key={`${item}:${index}`}
                    className="inline-flex items-center gap-1.5"
                  >
                    {index > 0 ? <span aria-hidden="true">·</span> : null}
                    <span>{item}</span>
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        </div>
        <WorkspaceCloseButton
          onClick={onClose}
          label={t("members.drawer.close")}
          className="absolute top-3 right-4 hidden lg:inline-flex"
        />
      </div>
    </div>
  );
};
