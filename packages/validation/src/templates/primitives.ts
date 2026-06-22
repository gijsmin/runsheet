import { z } from "zod";

/** Required template name: trimmed, 1–120 chars, case-folded-unique per (event, type). */
export const templateNameSchema = z.string().trim().min(1).max(120);

/** Trimmed template description; null clears, ≤ 500 chars. */
export const templateDescriptionSchema = z.string().trim().max(500).nullable();
