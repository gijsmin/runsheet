import {
  type DeviceKind,
  parseUserAgent,
} from "@/modules/account/lib/parse-user-agent";

export type SessionRowSource = {
  id: string;
  userAgent: string | null;
  ipAddress: string | null;
  city: string | null;
  country: string | null;
  isCurrent: boolean;
  createdAt: string | Date;
  expiresAt: string | Date;
};

export type SessionRowCopy = {
  unknownDevice: string;
  unknownIpAddress: string;
  currentActivity: string;
  signedInPrefix: string;
  expiresPrefix: string;
};

export type FormattedSessionRow = {
  id: string;
  deviceLabel: string;
  deviceIconKind: DeviceKind;
  locationLabel: string | null;
  ipAddressLabel: string;
  activityLabel: string;
  signedInLabel: string;
  expiresLabel: string;
  isCurrent: boolean;
};

export type ActiveSessionCountCopy = {
  one: string;
  other: string;
};

export const formatActiveSessionCount = (
  count: number,
  copy: ActiveSessionCountCopy,
): string =>
  (count === 1 ? copy.one : copy.other).replace("{count}", String(count));

export const formatSessionRow = (
  session: SessionRowSource,
  copy: SessionRowCopy,
  locale = "en-US",
  now: Date = new Date(),
): FormattedSessionRow => {
  const parsed = parseUserAgent(session.userAgent);
  return {
    id: session.id,
    deviceLabel:
      parsed.label === "Unknown device" ? copy.unknownDevice : parsed.label,
    deviceIconKind: parsed.deviceType,
    locationLabel: formatLocation(session.city, session.country),
    ipAddressLabel: session.ipAddress ?? copy.unknownIpAddress,
    activityLabel: session.isCurrent
      ? copy.currentActivity
      : formatRelativeTime(session.createdAt, locale, now),
    signedInLabel: `${copy.signedInPrefix} ${formatDateTime(
      session.createdAt,
      locale,
    )}`,
    expiresLabel: `${copy.expiresPrefix} ${formatDateTime(
      session.expiresAt,
      locale,
    )}`,
    isCurrent: session.isCurrent,
  };
};

/**
 * Composes `"City, CC"`, `"CC"`, or `null` from the geolocation fields
 * persisted at session creation via Cloudflare edge headers.
 */
export const formatLocation = (
  city: string | null,
  country: string | null,
): string | null => {
  const c = city?.trim() || null;
  const cc = country?.trim() || null;
  if (c && cc) return `${c}, ${cc}`;
  return c ?? cc;
};

export const canRevokeSessionRow = (session: { isCurrent: boolean }): boolean =>
  !session.isCurrent;

export const formatDateTime = (
  value: string | Date,
  locale = "en-US",
): string =>
  new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));

export const formatRelativeTime = (
  value: string | Date,
  locale = "en-US",
  now: Date = new Date(),
): string => {
  const target = new Date(value);
  const diffSeconds = Math.round((target.getTime() - now.getTime()) / 1000);
  const absSeconds = Math.abs(diffSeconds);

  const units: ReadonlyArray<[Intl.RelativeTimeFormatUnit, number]> = [
    ["year", 60 * 60 * 24 * 365],
    ["month", 60 * 60 * 24 * 30],
    ["week", 60 * 60 * 24 * 7],
    ["day", 60 * 60 * 24],
    ["hour", 60 * 60],
    ["minute", 60],
  ];

  const formatter = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  for (const [unit, secondsPerUnit] of units) {
    if (absSeconds >= secondsPerUnit) {
      return formatter.format(Math.round(diffSeconds / secondsPerUnit), unit);
    }
  }
  return formatter.format(diffSeconds, "second");
};
