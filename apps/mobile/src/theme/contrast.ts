const hexChannel = (hex: string, offset: number): number =>
  Number.parseInt(hex.slice(offset, offset + 2), 16) / 255;

const linearChannel = (value: number): number =>
  value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;

/** WCAG 2 relative luminance for a six-digit hex color. */
const relativeLuminance = (hex: string): number => {
  if (!/^#[0-9a-f]{6}$/iu.test(hex)) {
    throw new Error(`Expected a six-digit hex color, received ${hex}`);
  }
  const red = linearChannel(hexChannel(hex, 1));
  const green = linearChannel(hexChannel(hex, 3));
  const blue = linearChannel(hexChannel(hex, 5));
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};

/** WCAG contrast ratio, from 1:1 through 21:1. */
export const contrastRatio = (left: string, right: string): number => {
  const lighter = Math.max(relativeLuminance(left), relativeLuminance(right));
  const darker = Math.min(relativeLuminance(left), relativeLuminance(right));
  return (lighter + 0.05) / (darker + 0.05);
};

const toByte = (value: number): string =>
  Math.round(value).toString(16).padStart(2, "0");

/**
 * Alpha-composites an rgba() (or hex) color over an opaque hex base, returning a
 * six-digit hex. Glass tokens carry alpha, so contrast must be checked against
 * the worst-case content that could sit behind them (pure white, pure black).
 */
export const flattenOver = (color: string, base: string): string => {
  const rgba = color.match(
    /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)$/u,
  );
  if (!rgba) return color; // already an opaque hex
  const [r, g, b] = [rgba[1], rgba[2], rgba[3]].map(Number) as [
    number,
    number,
    number,
  ];
  const alpha = rgba[4] === undefined ? 1 : Number(rgba[4]);
  const baseR = hexChannel(base, 1) * 255;
  const baseG = hexChannel(base, 3) * 255;
  const baseB = hexChannel(base, 5) * 255;
  return `#${toByte(r * alpha + baseR * (1 - alpha))}${toByte(
    g * alpha + baseG * (1 - alpha),
  )}${toByte(b * alpha + baseB * (1 - alpha))}`;
};
