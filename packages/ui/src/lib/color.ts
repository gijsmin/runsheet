/**
 * Hex / RGB / HSV colour conversions shared by the colour controls. Hue is in
 * degrees [0, 360); saturation and value in [0, 1]; RGB channels in [0, 255].
 * Output hex is always uppercase `#RRGGBB` (no alpha).
 */

const HEX_PATTERN = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export const isValidHex = (raw: string): boolean =>
  HEX_PATTERN.test(raw.trim());

/** Normalize a valid 3/6-digit hex to uppercase `#RRGGBB`; `null` if invalid. */
export const normalizeHex = (raw: string): string | null => {
  const value = raw.trim();
  if (!HEX_PATTERN.test(value)) return null;
  const body = value.slice(1);
  const full =
    body.length === 3
      ? body
          .split("")
          .map((char) => char + char)
          .join("")
      : body;
  return `#${full.toUpperCase()}`;
};

const channelToHex = (n: number): string =>
  Math.min(255, Math.max(0, Math.round(n)))
    .toString(16)
    .padStart(2, "0");

export const hexToRgb = (hex: string): [number, number, number] => {
  const normalized = normalizeHex(hex) ?? "#000000";
  const int = Number.parseInt(normalized.slice(1), 16);
  return [(int >> 16) & 255, (int >> 8) & 255, int & 255];
};

export const rgbToHex = (r: number, g: number, b: number): string =>
  `#${channelToHex(r)}${channelToHex(g)}${channelToHex(b)}`.toUpperCase();

export const rgbToHsv = (
  r: number,
  g: number,
  b: number,
): [number, number, number] => {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;
  let h = 0;
  if (delta !== 0) {
    if (max === rn) h = ((gn - bn) / delta) % 6;
    else if (max === gn) h = (bn - rn) / delta + 2;
    else h = (rn - gn) / delta + 4;
    h = h * 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : delta / max;
  return [h, s, max];
};

export const hsvToRgb = (
  h: number,
  s: number,
  v: number,
): [number, number, number] => {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let rgb: [number, number, number];
  if (h < 60) rgb = [c, x, 0];
  else if (h < 120) rgb = [x, c, 0];
  else if (h < 180) rgb = [0, c, x];
  else if (h < 240) rgb = [0, x, c];
  else if (h < 300) rgb = [x, 0, c];
  else rgb = [c, 0, x];
  return [(rgb[0] + m) * 255, (rgb[1] + m) * 255, (rgb[2] + m) * 255];
};

export const hexToHsv = (hex: string): [number, number, number] =>
  rgbToHsv(...hexToRgb(hex));

export const hsvToHex = (h: number, s: number, v: number): string =>
  rgbToHex(...hsvToRgb(h, s, v));

/** Perceived-luminance test, to pick a contrasting foreground on a swatch. */
export const isLightColor = (hex: string): boolean => {
  const [r, g, b] = hexToRgb(hex);
  return 0.299 * r + 0.587 * g + 0.114 * b > 140;
};
