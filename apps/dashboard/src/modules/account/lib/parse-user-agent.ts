import { UAParser } from "ua-parser-js";

export type DeviceKind = "mobile" | "tablet" | "desktop";

export type ParsedUserAgent = {
  browser: string | null;
  platform: string | null;
  deviceType: DeviceKind;
  label: string;
};

const UNKNOWN_DEVICE = "Unknown device";

/** Dashboard-only user-agent labeling backed by ua-parser-js. */
export const parseUserAgent = (
  userAgent: string | null | undefined,
): ParsedUserAgent => {
  const source = userAgent?.trim();
  if (!source) return unknownDevice();

  const parser = new UAParser(source);
  const browser = normalizeBrowser(parser.getBrowser().name);
  const platform = normalizePlatform(parser);
  const deviceType = resolveDeviceType(parser);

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

const normalizeBrowser = (name: string | undefined): string | null => {
  if (!name) return null;
  if (name === "Mobile Safari") return "Safari";
  if (name === "Mobile Chrome") return "Chrome";
  if (name === "Chrome WebView") return "Chrome";
  if (name === "Edge") return "Edge";
  return name;
};

const normalizePlatform = (parser: UAParser): string | null => {
  const device = parser.getDevice();
  if (device.model === "iPhone") return "iPhone";
  if (device.model === "iPad") return "iPad";

  const os = parser.getOS().name;
  if (!os) return null;
  if (os === "Mac OS" || os === "macOS") return "macOS";
  if (os === "iOS") return "iPhone";
  if (os === "iPadOS") return "iPad";
  if (os === "Android") return "Android";
  if (os === "Windows" || os.startsWith("Windows")) return "Windows";
  if (os === "Linux" || os.startsWith("Ubuntu") || os === "Fedora") {
    return "Linux";
  }
  if (os === "Chromium OS" || os === "Chrome OS") return "Chrome OS";
  return os;
};

const resolveDeviceType = (parser: UAParser): DeviceKind => {
  const t = parser.getDevice().type;
  if (t === "mobile" || t === "wearable") return "mobile";
  if (t === "tablet") return "tablet";
  return "desktop";
};
