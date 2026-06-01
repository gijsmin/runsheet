import { cn } from "@runsheet/ui/lib/utils";
import type { ReactNode } from "react";

type UrlSlugPreviewProps = {
  prefix: string;
  currentLabel: ReactNode;
  currentSlug: string;
  newLabel: ReactNode;
  newSlug: string;
  showFullUrlTitle?: boolean | undefined;
  className?: string | undefined;
};

/**
 * Two-row before/after preview for a slug change. Renders the rounded
 * surface, the current/new labels, and the prefixed slug fragments.
 * Used by event and workspace slug-change confirmation dialogs.
 */
export const UrlSlugPreview = ({
  prefix,
  currentLabel,
  currentSlug,
  newLabel,
  newSlug,
  showFullUrlTitle,
  className,
}: UrlSlugPreviewProps) => (
  <div
    className={cn(
      "rounded-lg border border-border-1 bg-surface-2 p-3",
      className,
    )}
  >
    <UrlSlugPreviewRow
      label={currentLabel}
      prefix={prefix}
      slug={currentSlug}
      showFullUrlTitle={showFullUrlTitle}
    />
    <div className="my-2 border-t border-border-1" />
    <UrlSlugPreviewRow
      label={newLabel}
      prefix={prefix}
      slug={newSlug}
      emphasized
      showFullUrlTitle={showFullUrlTitle}
    />
  </div>
);

const UrlSlugPreviewRow = ({
  emphasized,
  label,
  prefix,
  showFullUrlTitle,
  slug,
}: {
  emphasized?: boolean | undefined;
  label: ReactNode;
  prefix: string;
  showFullUrlTitle?: boolean | undefined;
  slug: string;
}) => (
  <div className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-start gap-3">
    <span className="pt-0.5 text-xs font-medium text-text-3">{label}</span>
    <span
      className={cn(
        "min-w-0 break-all font-mono text-xs leading-5",
        emphasized ? "text-foreground" : "text-text-3",
      )}
      title={showFullUrlTitle ? `${prefix}${slug}` : undefined}
    >
      <span className="text-text-3">{prefix}</span>
      {slug}
    </span>
  </div>
);
