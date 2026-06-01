/** Deterministic FNV-1a-style 32-bit hash of a string seed. */
export function hashSeed(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h | 0);
}

/** Pastel background and dark foreground inline style derived from a seed, sized for small chips. */
export function seedToColors(seed: string): {
  backgroundColor: string;
  color: string;
} {
  const hue = hashSeed(seed) % 360;
  return {
    backgroundColor: `oklch(0.92 0.04 ${hue})`,
    color: `oklch(0.32 0.06 ${hue})`,
  };
}

/** Mid-tone two-stop diagonal gradient inline style derived from a seed, sized for larger surfaces. */
export function seedToSurface(seed: string): { backgroundImage: string } {
  const h = hashSeed(seed);
  const hue1 = h % 360;
  const hue2 = (hue1 + 50) % 360;
  const angle = 135 + (h % 90);
  return {
    backgroundImage: `linear-gradient(${angle}deg, oklch(0.62 0.10 ${hue1}), oklch(0.48 0.12 ${hue2}))`,
  };
}
