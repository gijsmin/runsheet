import { describe, expect, it } from "vitest";
import {
  COOKIE_CONSENT_STORAGE_KEY,
  clearCookieConsent,
  hasAnalyticsConsent,
  readCookieConsent,
  readEffectiveCookieConsent,
  writeCookieConsent,
} from "./cookie-consent";

class MemoryStorage implements Storage {
  private readonly values = new Map<string, string>();

  get length(): number {
    return this.values.size;
  }

  clear(): void {
    this.values.clear();
  }

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  key(index: number): string | null {
    return [...this.values.keys()][index] ?? null;
  }

  removeItem(key: string): void {
    this.values.delete(key);
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }
}

describe("cookie consent storage", () => {
  it("treats missing and malformed storage as undecided", () => {
    const storage = new MemoryStorage();
    expect(readCookieConsent(storage)).toBeNull();

    storage.setItem(COOKIE_CONSENT_STORAGE_KEY, "maybe");
    expect(readCookieConsent(storage)).toBeNull();

    storage.setItem(
      COOKIE_CONSENT_STORAGE_KEY,
      JSON.stringify({ version: 1, decision: "accepted" }),
    );
    expect(readCookieConsent(storage)).toBeNull();
  });

  it("round-trips accepted and declined choices", () => {
    const storage = new MemoryStorage();

    writeCookieConsent("accepted", storage);
    expect(readCookieConsent(storage)).toBe("accepted");
    expect(storage.getItem(COOKIE_CONSENT_STORAGE_KEY)).toBe("accepted");
    expect(hasAnalyticsConsent(storage)).toBe(true);

    writeCookieConsent("declined", storage);
    expect(readCookieConsent(storage)).toBe("declined");
    expect(storage.getItem(COOKIE_CONSENT_STORAGE_KEY)).toBe("declined");
    expect(hasAnalyticsConsent(storage)).toBe(false);
  });

  it("treats consent as accepted when the consent gate is disabled", () => {
    const storage = new MemoryStorage();

    expect(
      readEffectiveCookieConsent({ cookieConsentEnabled: false }, storage),
    ).toBe("accepted");
    expect(hasAnalyticsConsent(storage, { cookieConsentEnabled: false })).toBe(
      true,
    );

    writeCookieConsent("declined", storage);
    expect(
      readEffectiveCookieConsent({ cookieConsentEnabled: false }, storage),
    ).toBe("accepted");
    expect(hasAnalyticsConsent(storage, { cookieConsentEnabled: false })).toBe(
      true,
    );
  });

  it("keeps stored-choice behavior when the consent gate is enabled", () => {
    const storage = new MemoryStorage();

    expect(
      readEffectiveCookieConsent({ cookieConsentEnabled: true }, storage),
    ).toBeNull();

    writeCookieConsent("declined", storage);
    expect(
      readEffectiveCookieConsent({ cookieConsentEnabled: true }, storage),
    ).toBe("declined");
    expect(hasAnalyticsConsent(storage, { cookieConsentEnabled: true })).toBe(
      false,
    );
  });

  it("clears the stored choice", () => {
    const storage = new MemoryStorage();

    writeCookieConsent("accepted", storage);
    clearCookieConsent(storage);

    expect(readCookieConsent(storage)).toBeNull();
  });
});
