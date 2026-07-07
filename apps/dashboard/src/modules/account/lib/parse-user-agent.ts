export type DeviceKind = "mobile" | "tablet" | "desktop";

export type ParsedUserAgent = {
  browser: string | null;
  platform: string | null;
  deviceType: DeviceKind;
  label: string;
};

const UNKNOWN_DEVICE = "Unknown device";

/** Dashboard-only coarse user-agent labeling for the sessions list. */
export const parseUserAgent = (
  userAgent: string | null | undefined,
): ParsedUserAgent => {
  const source = userAgent?.trim();
  if (!source) return unknownDevice();

  const browser = detectBrowser(source);
  const platform = detectPlatform(source);
  const deviceType = detectDeviceType(source);

  if (!browser && !platform) {
    return { ...unknownDevice(), deviceType };
  }

  const label =
    platform && browser
      ? `${platform} · ${browser}`
      : (platform ?? browser ?? UNKNOWN_DEVICE);

  return {
    browser: browser ?? null,
    platform: platform ?? null,
    deviceType,
    label,
  };
};

const unknownDevice = (): ParsedUserAgent => ({
  browser: null,
  platform: null,
  deviceType: "desktop",
  label: UNKNOWN_DEVICE,
});

const detectBrowser = (source: string): string | null => {
  if (/\bEdg\//.test(source)) return "Edge";
  if (/\bFirefox\//.test(source)) return "Firefox";
  if (/\bChrome\//.test(source) || /\bCriOS\//.test(source)) return "Chrome";
  if (/\bSafari\//.test(source)) return "Safari";
  return null;
};

const detectPlatform = (source: string): string | null => {
  if (source.includes("iPad")) return "iPad";
  if (source.includes("iPhone")) return "iPhone";
  if (source.includes("Android")) return "Android";
  if (source.includes("Windows")) return "Windows";
  if (source.includes("Mac OS X") || source.includes("Macintosh")) {
    return "macOS";
  }
  if (source.includes("CrOS")) return "Chrome OS";
  if (source.includes("Linux")) return "Linux";
  return null;
};

const detectDeviceType = (source: string): DeviceKind => {
  if (source.includes("iPad")) return "tablet";
  if (source.includes("iPhone")) return "mobile";
  if (source.includes("Android")) {
    return source.includes("Mobile") ? "mobile" : "tablet";
  }
  return "desktop";
};
