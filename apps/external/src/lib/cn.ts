import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Local class-name helper for the external app: `clsx` + `tailwind-merge`. The
 * briefing renderer uses only standard Tailwind utilities, so the dashboard's
 * custom font-size merge config (`@runsheet/ui`'s `cn`) is unnecessary here —
 * keeping this local avoids depending on a `@runsheet/ui` runtime component.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
