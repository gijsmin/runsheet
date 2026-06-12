export const COOKIE_CONSENT_STORAGE_KEY = "runsheet_cookie_consent_v1";

export type CookieConsent = "accepted" | "declined";

export type CookieConsentOptions = {
  cookieConsentEnabled: boolean;
};

const isCookieConsent = (value: unknown): value is CookieConsent =>
  value === "accepted" || value === "declined";

const getBrowserStorage = (): Storage | undefined => {
  if (typeof window === "undefined") return undefined;
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
};

export function readCookieConsent(
  storage: Pick<Storage, "getItem"> | undefined = getBrowserStorage(),
): CookieConsent | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(COOKIE_CONSENT_STORAGE_KEY);
    return isCookieConsent(raw) ? raw : null;
  } catch {
    return null;
  }
}

export function writeCookieConsent(
  consent: CookieConsent,
  storage: Pick<Storage, "setItem"> | undefined = getBrowserStorage(),
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(COOKIE_CONSENT_STORAGE_KEY, consent);
    return true;
  } catch {
    return false;
  }
}

export function clearCookieConsent(
  storage: Pick<Storage, "removeItem"> | undefined = getBrowserStorage(),
): boolean {
  if (!storage) return false;
  try {
    storage.removeItem(COOKIE_CONSENT_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

/** Resolve the effective consent decision for the current consent mode. */
export function readEffectiveCookieConsent(
  options: CookieConsentOptions,
  storage: Pick<Storage, "getItem"> | undefined = getBrowserStorage(),
): CookieConsent | null {
  if (!options.cookieConsentEnabled) return "accepted";
  return readCookieConsent(storage);
}

/** Returns whether analytics may run for the current consent mode. */
export function hasAnalyticsConsent(
  storage: Pick<Storage, "getItem"> | undefined = getBrowserStorage(),
  options: CookieConsentOptions = { cookieConsentEnabled: true },
): boolean {
  return readEffectiveCookieConsent(options, storage) === "accepted";
}
