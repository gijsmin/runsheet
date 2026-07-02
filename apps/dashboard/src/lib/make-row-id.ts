/** Client-only draft row id: `<prefix>-<uuid>` (Math.random fallback for non-secure contexts). */
export const makeRowId = (prefix: string): string =>
  `${prefix}-${globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)}`;
