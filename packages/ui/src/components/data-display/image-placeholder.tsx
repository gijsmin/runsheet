import type * as React from "react";
import { seedToSurface } from "../../lib/seed";
import { cn } from "../../lib/utils";

interface ImagePlaceholderProps {
  seed: string;
  className?: string | undefined;
  "aria-label"?: string | undefined;
  children?: React.ReactNode | undefined;
}

/** Deterministic solid-colour surface derived from a seed, used as an image fallback. */
export function ImagePlaceholder({
  seed,
  className,
  "aria-label": ariaLabel,
  children,
}: ImagePlaceholderProps) {
  const baseClassName = cn(
    "relative flex items-center justify-center overflow-hidden",
    className,
  );

  if (typeof ariaLabel === "string" && ariaLabel.length > 0) {
    return (
      <div
        data-slot="image-placeholder"
        role="img"
        aria-label={ariaLabel}
        className={baseClassName}
        style={seedToSurface(seed)}
      >
        {children}
      </div>
    );
  }

  return (
    <div
      data-slot="image-placeholder"
      aria-hidden="true"
      className={baseClassName}
      style={seedToSurface(seed)}
    >
      {children}
    </div>
  );
}
