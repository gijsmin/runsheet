import { cn } from "@runsheet/ui/lib/utils";
import type { ReactNode, SVGProps } from "react";

/**
 * Icon set for the static attendee-detail design page. Glyphs are ported 1:1
 * from the approved prototype's inline SVG sprite
 * (docs/designs/attendees/detail/attendee-detail.html) so the rendered page
 * matches the reference screenshots exactly; lucide equivalents diverge in
 * stroke/shape. Each glyph inlines its own paths (no shared `<use>` ids) so it
 * is safe to render multiple instances. Color comes from `currentColor`.
 */
type IconDef = { viewBox?: string; node: ReactNode };

const ICONS = {
  "ic-overview": {
    node: (
      <>
        <rect
          x="2.5"
          y="2.5"
          width="11"
          height="11"
          rx="2"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
        />
        <path d="M2.5 6.5h11" stroke="currentColor" strokeWidth="1.4" />
      </>
    ),
  },
  "ic-items": {
    node: (
      <>
        <rect
          x="3"
          y="6.5"
          width="10"
          height="7"
          rx="1.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
        />
        <path
          d="M5.5 6.5V5a2.5 2.5 0 0 1 5 0v1.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
        />
      </>
    ),
  },
  "ic-briefings": {
    node: (
      <path
        d="M3 4.5a1.5 1.5 0 0 1 1.5-1.5h7A1.5 1.5 0 0 1 13 4.5v5A1.5 1.5 0 0 1 11.5 11H6.5L4 13.3V4.5Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    ),
  },
  "ic-templates": {
    node: (
      <>
        <rect
          x="3"
          y="3"
          width="10"
          height="10"
          rx="1.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
        />
        <path
          d="M3 6.5h10M6.5 6.5V13"
          stroke="currentColor"
          strokeWidth="1.4"
        />
      </>
    ),
  },
  "ic-checkin": {
    node: (
      <path
        d="M3.5 8.3 6.5 11l6-6.2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ),
  },
  "ic-activity": {
    node: (
      <path
        d="M2 8.5h2.5L6 5l2.5 6.5L10 8h4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ),
  },
  "ic-reports": {
    node: (
      <>
        <path
          d="M3 13V6M7 13V3.5M11 13V8.5"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M2 13.5h12"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </>
    ),
  },
  "ic-members": {
    node: (
      <>
        <circle
          cx="6"
          cy="6.5"
          r="2.4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
        />
        <path
          d="M2 13c.6-2 2.2-3 4-3s3.4 1 4 3"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <circle
          cx="11"
          cy="6"
          r="1.8"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
        />
        <path
          d="M10.2 9.6c1.6 0 3 .9 3.6 2.4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </>
    ),
  },
  "ic-settings": {
    node: (
      <>
        <circle
          cx="8"
          cy="8"
          r="2"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
        />
        <path
          d="M8 1.8v1.6M8 12.6v1.6M3.6 3.6l1.1 1.1M11.3 11.3l1.1 1.1M1.8 8h1.6M12.6 8h1.6M3.6 12.4l1.1-1.1M11.3 4.7l1.1-1.1"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </>
    ),
  },
  "ic-chev": {
    node: (
      <path
        d="m6 4 4 4-4 4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ),
  },
  "ic-chev-down": {
    node: (
      <path
        d="m4 6 4 4 4-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ),
  },
  "ic-back": {
    node: (
      <path
        d="m9 4-4 4 4 4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ),
  },
  "ic-arrow-left": {
    node: (
      <path
        d="M13 8H3M7 4 3 8l4 4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ),
  },
  "ic-plus": {
    node: (
      <path
        d="M8 3v10M3 8h10"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    ),
  },
  "ic-check": {
    node: (
      <path
        d="m4 8.5 2.5 2.5L12 5.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ),
  },
  "ic-x": {
    node: (
      <path
        d="m4.5 4.5 7 7M11.5 4.5l-7 7"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    ),
  },
  "ic-dots": {
    node: (
      <>
        <circle cx="4" cy="8" r="1.2" fill="currentColor" />
        <circle cx="8" cy="8" r="1.2" fill="currentColor" />
        <circle cx="12" cy="8" r="1.2" fill="currentColor" />
      </>
    ),
  },
  "ic-mail": {
    node: (
      <>
        <rect
          x="2.5"
          y="3.5"
          width="11"
          height="9"
          rx="1.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
        />
        <path
          d="m3 5 5 4 5-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>
    ),
  },
  "ic-car": {
    node: (
      <>
        <path
          d="M3 11V8.5l1.5-3a1.5 1.5 0 0 1 1.4-1h4.2a1.5 1.5 0 0 1 1.4 1L13 8.5V11"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <rect
          x="2"
          y="11"
          width="12"
          height="2.5"
          rx="0.6"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
        />
        <circle cx="5" cy="13" r="0.9" fill="currentColor" />
        <circle cx="11" cy="13" r="0.9" fill="currentColor" />
      </>
    ),
  },
  "ic-meal": {
    node: (
      <path
        d="M4 2v6c0 .8.7 1.5 1.5 1.5S7 8.8 7 8V2M5.5 2v4M11 2v6.5h-1.5L10 14M11 8.5L11.5 14"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ),
  },
  "ic-wrist": {
    node: (
      <>
        <rect
          x="2"
          y="6"
          width="12"
          height="4"
          rx="1"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
        />
        <path
          d="M5 4v2M11 4v2M5 10v2M11 10v2"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </>
    ),
  },
  "ic-user-plus": {
    node: (
      <>
        <circle
          cx="6.5"
          cy="6"
          r="2.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
        />
        <path
          d="M2 13c.5-2 2.2-3 4.5-3s4 1 4.5 3"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <path
          d="M12.5 3v4M10.5 5h4"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </>
    ),
  },
  "ic-send": {
    node: (
      <>
        <path
          d="m13.5 2.5-11 5 4 1.5 1.5 4 5.5-10.5Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path
          d="m6.5 9 4-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </>
    ),
  },
  "ic-menu": {
    node: (
      <path
        d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    ),
  },
  // Attendee status ring (green). viewBox 14×14 in the source; color via class.
  "st-attendees": {
    viewBox: "0 0 14 14",
    node: (
      <circle
        cx="7"
        cy="7"
        r="6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      />
    ),
  },
} satisfies Record<string, IconDef>;

export type IconName = keyof typeof ICONS;

export type IconProps = Omit<SVGProps<SVGSVGElement>, "name"> & {
  name: IconName;
  size?: number;
};

export const Icon = ({ name, size = 16, className, ...props }: IconProps) => {
  const def: IconDef = ICONS[name];
  return (
    <svg
      viewBox={def.viewBox ?? "0 0 16 16"}
      width={size}
      height={size}
      fill="none"
      aria-hidden="true"
      className={cn("block shrink-0", className)}
      {...props}
    >
      {def.node}
    </svg>
  );
};
