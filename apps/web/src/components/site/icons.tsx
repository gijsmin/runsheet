import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

/**
 * Inline SVGs copied from docs/designs/coming-soon. All are decorative by default
 * (`aria-hidden`); pass `aria-hidden={false}` + a `role`/`aria-label` to expose one.
 */

/** Runsheet glyph — three run-sheet lines. Uses currentColor so the tile sets the hue. */
export function LogoGlyph(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M6 8h12" />
      <path d="M6 12h8.5" />
      <path d="M6 16h5" />
    </svg>
  );
}

/** Right arrow with angled tail, used on primary CTAs. */
export function ArrowIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" {...props}>
      <path
        d="M3 8h9M8.5 4l4 4-4 4"
        stroke="currentColor"
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Check mark, used in the attendee mockup. */
export function CheckIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" {...props}>
      <path
        d="M3 8.5l3 2.8L13 4.5"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Chevron down, used by the language switcher. */
export function ChevronDownIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" {...props}>
      <path
        d="M4 6l4 4 4-4"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Feature-card icons (one per feature, paired with copy in src/lib/site-content.ts). */
export function GuestlistsIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <rect
        x="4"
        y="4"
        width="6.5"
        height="16"
        rx="1.6"
        stroke="currentColor"
        strokeWidth={1.7}
      />
      <rect
        x="13.5"
        y="4"
        width="6.5"
        height="16"
        rx="1.6"
        stroke="currentColor"
        strokeWidth={1.7}
      />
    </svg>
  );
}

export function PartnerOrdersIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path
        d="M9.5 8.5H8a4 4 0 100 8h1.5"
        stroke="currentColor"
        strokeWidth={1.7}
        strokeLinecap="round"
      />
      <path
        d="M14.5 8.5H16a4 4 0 010 8h-1.5"
        stroke="currentColor"
        strokeWidth={1.7}
        strokeLinecap="round"
      />
      <path
        d="M8.5 12.5h7"
        stroke="currentColor"
        strokeWidth={1.7}
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ItemsIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path
        d="M4 8.5A1.5 1.5 0 015.5 7h13A1.5 1.5 0 0120 8.5v2a2 2 0 000 4v1A1.5 1.5 0 0118.5 21h-13A1.5 1.5 0 014 19.5v-1a2 2 0 000-4v-2z"
        stroke="currentColor"
        strokeWidth={1.7}
        strokeLinejoin="round"
      />
      <path
        d="M14 7.5v13"
        stroke="currentColor"
        strokeWidth={1.7}
        strokeDasharray="2 2.4"
      />
    </svg>
  );
}

export function ApprovalsIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path
        d="M4 6.5h10M4 12h10M4 17.5h6"
        stroke="currentColor"
        strokeWidth={1.7}
        strokeLinecap="round"
      />
      <path
        d="M16.5 16l2 2 3.5-3.8"
        stroke="currentColor"
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function BriefingsIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <rect
        x="5"
        y="3.5"
        width="14"
        height="17"
        rx="2.2"
        stroke="currentColor"
        strokeWidth={1.7}
      />
      <path
        d="M8.5 8.5h7M8.5 12h7M8.5 15.5h4"
        stroke="currentColor"
        strokeWidth={1.7}
        strokeLinecap="round"
      />
    </svg>
  );
}

export function CheckinIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <rect
        x="5"
        y="4.5"
        width="14"
        height="16"
        rx="2"
        stroke="currentColor"
        strokeWidth={1.7}
      />
      <path d="M9 4.5a3 3 0 016 0" stroke="currentColor" strokeWidth={1.7} />
      <path
        d="M9 16.5v-2.5M12 16.5v-5M15 16.5v-3.5"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </svg>
  );
}
