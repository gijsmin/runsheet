import { guestlistPalette, type ThemeScheme } from "@/theme/tokens";

const HEX = /^#[0-9a-f]{6}$/iu;

/** djb2 — stable across devices so a guestlist's fallback color never drifts. */
const hash = (value: string): number => {
  let acc = 5381;
  for (let index = 0; index < value.length; index += 1) {
    acc = (acc * 33) ^ value.charCodeAt(index);
  }
  return acc >>> 0;
};

/**
 * The guestlist marker color: the server-set hex when valid, else a
 * deterministic palette pick from the guestlist id (never array order, so it is
 * stable across devices and reorders). Null id → neutral. The guestlist name
 * always accompanies the marker, so color is never the sole indicator.
 */
export const guestlistBarColor = (
  guestlistId: string | null,
  storedColor: string | null | undefined,
  scheme: ThemeScheme,
  neutral: string,
): string => {
  if (storedColor && HEX.test(storedColor)) return storedColor;
  if (!guestlistId) return neutral;
  const palette = guestlistPalette[scheme];
  return palette[hash(guestlistId) % palette.length] ?? neutral;
};
