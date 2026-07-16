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
