import type { ReactNode } from "react";
import { cn } from "../../lib/utils";

type BrandMarkSize = "sm" | "md";

const BRAND_MARK_SIZES: Record<BrandMarkSize, string> = {
  sm: "size-6 rounded-md text-xs",
  md: "size-9 rounded-md text-base",
};

/**
 * Square brand tile (dark fill, light glyph) for auth/marketing surfaces.
 * Decorative by default; pass `label` to change the glyph (v2.5 brand mark).
 */
export const BrandMark = ({
  size = "md",
  label = "A",
  className,
}: {
  size?: BrandMarkSize;
  label?: ReactNode;
  className?: string;
}) => (
  <span
    aria-hidden="true"
    className={cn(
      "inline-flex shrink-0 items-center justify-center bg-foreground font-semibold tracking-tight text-background",
      BRAND_MARK_SIZES[size],
      className,
    )}
  >
    {label}
  </span>
);

type AuthCardSize = "md" | "wide";

const AUTH_CARD_SIZES: Record<AuthCardSize, string> = {
  md: "sm:max-w-auth-md",
  wide: "sm:max-w-auth-wide",
};

/**
 * Centered card for auth and invitation surfaces: borderless/transparent on
 * mobile, a framed card with the auth shadow at >=sm. Drop a form inside.
 */
export const AuthCard = ({
  children,
  className,
  size = "md",
}: {
  children: ReactNode;
  className?: string;
  size?: AuthCardSize;
}) => (
  <div
    className={cn(
      "w-full max-w-full border-0 bg-transparent p-0 shadow-none",
      "sm:rounded-auth-card sm:border sm:bg-card sm:px-9 sm:pt-9 sm:pb-7 sm:shadow-[var(--shadow-card-auth)]",
      "sm:dark:border-border-3",
      "animate-fade-up text-card-foreground",
      AUTH_CARD_SIZES[size],
      className,
    )}
  >
    {children}
  </div>
);

/**
 * Full-page shell for auth / invite routes: a brand row, a centered content
 * slot (put an `AuthCard` here), and an optional legal footer. Copy is a prop
 * (`brandLabel`, `legalLinks`) so the design system stays i18n-agnostic —
 * callers supply localized strings/links.
 */
export const AuthLayout = ({
  children,
  brandLabel,
  legalLinks,
  mark,
  className,
}: {
  children: ReactNode;
  brandLabel?: ReactNode;
  legalLinks?: ReactNode;
  mark?: ReactNode;
  className?: string;
}) => (
  <main
    className={cn(
      "relative flex min-h-svh flex-col bg-background bg-auth-page",
      className,
    )}
  >
    <div className="flex items-center gap-2.5 px-6 pt-6 sm:absolute sm:top-8 sm:left-8 sm:px-0 sm:pt-0">
      {mark ?? <BrandMark size="sm" />}
      {brandLabel ? (
        <span className="text-sm font-semibold tracking-tight text-foreground">
          {brandLabel}
        </span>
      ) : null}
    </div>

    <div className="flex flex-1 items-center justify-center px-6 py-10 sm:py-20">
      {children}
    </div>

    {legalLinks ? (
      <div className="px-6 py-6 sm:absolute sm:bottom-6 sm:left-8 sm:py-0">
        {legalLinks}
      </div>
    ) : null}
  </main>
);
