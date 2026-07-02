/** Uppercases a hex color, expanding short `#RGB` to `#RRGGBB`. */
export const expandHexColor = (value: string): string => {
  const upper = value.toUpperCase();
  const short = /^#([A-F0-9])([A-F0-9])([A-F0-9])$/.exec(upper);
  if (short) {
    return `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}`;
  }
  return upper;
};
