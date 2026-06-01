import { type ClassValue, clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      // Custom font-size tokens defined in styles.css `@theme`. Without this
      // hint tailwind-merge treats them as colors and drops them when paired
      // with `text-text-*` color utilities.
      "font-size": ["text-or", "text-heading", "text-field", "text-xxs"],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
