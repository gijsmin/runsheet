import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { Spinner } from "@runsheet/ui/components/ui/spinner";
import {
  LaptopIcon,
  type LucideIcon,
  SmartphoneIcon,
  TabletIcon,
} from "lucide-react";
import type { RefCallback } from "react";
import {
  canRevokeSessionRow,
  type FormattedSessionRow,
} from "@/modules/account/lib/format-session-row";
import type { DeviceKind } from "@/modules/account/lib/parse-user-agent";

type SessionRowProps = {
  row: FormattedSessionRow;
  isRevoking: boolean;
  registerRevokeButton: RefCallback<HTMLButtonElement>;
  onRevoke: () => void;
};

const DEVICE_ICONS: Record<DeviceKind, LucideIcon> = {
  mobile: SmartphoneIcon,
  tablet: TabletIcon,
  desktop: LaptopIcon,
};

/** One active session row in the account Sessions tab. */
export const SessionRow = ({
  row,
  isRevoking,
  registerRevokeButton,
  onRevoke,
}: SessionRowProps) => {
  const t = useTranslation();
  const canRevoke = canRevokeSessionRow(row);
  const Icon = DEVICE_ICONS[row.deviceIconKind];
  const meta = [
    row.locationLabel,
    row.activityLabel,
    row.ipAddressLabel,
  ].filter((value): value is string => Boolean(value && value.length > 0));

  return (
    <li className="flex flex-col gap-3 border-border-1 border-b px-4 py-3 last:border-b-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-md border border-border-2 bg-muted text-text-2">
          <Icon className="size-4" aria-hidden="true" />
        </span>
        <div className="min-w-0 space-y-1">
          <p className="break-words text-sm font-medium leading-5 text-foreground">
            {row.deviceLabel}
          </p>
          <p className="text-xs leading-5 text-text-3">
            {meta.map((segment, index) => (
              <span key={segment}>
                {index > 0 ? <span aria-hidden="true"> · </span> : null}
                <span className="break-all">{segment}</span>
              </span>
            ))}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 justify-end">
        {canRevoke ? (
          <Button
            ref={registerRevokeButton}
            type="button"
            variant="outline"
            size="sm"
            disabled={isRevoking}
            onClick={onRevoke}
          >
            {isRevoking ? <Spinner data-icon="inline-start" /> : null}
            {isRevoking
              ? t("account.sessions.revoking")
              : t("account.sessions.revoke")}
          </Button>
        ) : (
          // biome-ignore lint/a11y/useAriaPropsSupportedByRole: The "this device" badge is only shown for the current session, so it's not interactive and doesn't need to be a button or link.
          <span
            className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-medium text-brand-soft-fg"
            aria-label={t("account.sessions.thisDeviceA11y")}
          >
            <span aria-hidden="true" className="size-2 rounded-full bg-brand" />
            {t("account.sessions.thisDevice")}
          </span>
        )}
      </div>
    </li>
  );
};
