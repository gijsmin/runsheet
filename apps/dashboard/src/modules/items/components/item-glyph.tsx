import { cn } from "@runsheet/ui/lib/utils";
import type { ComponentProps } from "react";

type ItemGlyphProps = ComponentProps<"svg"> & {
  icon: string | null | undefined;
};

export const ItemGlyph = ({ icon, className, ...props }: ItemGlyphProps) => (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.45"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={cn("size-4", className)}
    {...props}
  >
    <GlyphPath icon={icon} />
  </svg>
);

const GlyphPath = ({ icon }: { icon: string | null | undefined }) => {
  switch (icon) {
    case "wristband":
      return (
        <>
          <path d="M3.2 5.5h9.6a1.4 1.4 0 0 1 1.4 1.4v2.2a1.4 1.4 0 0 1-1.4 1.4H3.2a1.4 1.4 0 0 1-1.4-1.4V6.9a1.4 1.4 0 0 1 1.4-1.4Z" />
          <path d="M5.1 5.7v4.6M10.9 5.7v4.6M7.2 7.1h1.6M7.2 8.9h1.6" />
        </>
      );
    case "voucher":
      return (
        <>
          <path d="M2.4 4.6h11.2v2.1a1.2 1.2 0 0 0 0 2.6v2.1H2.4V9.3a1.2 1.2 0 0 0 0-2.6V4.6Z" />
          <path d="M6 6.2v1M6 8.8v1M9 6.2v3.6" />
        </>
      );
    case "meal":
      return (
        <>
          <path d="M4.2 2.3v4.1M5.7 2.3v4.1M3.4 6.4h3.1M5 6.4v7.3" />
          <path d="M10.5 2.5c1.2 1.1 1.8 2.6 1.8 4.3v.8h-2.2v6.1" />
        </>
      );
    case "forklift":
      return (
        <>
          <path d="M2.2 10.7h6.9V6.2H6.6L5.3 3.9H2.2v6.8Z" />
          <path d="M9.1 10.7h4.7M12.4 4.1v6.6M12.4 4.1h1.8" />
          <path d="M4.1 12.4a1.1 1.1 0 1 0 0-2.2 1.1 1.1 0 0 0 0 2.2ZM9.2 12.4a1.1 1.1 0 1 0 0-2.2 1.1 1.1 0 0 0 0 2.2Z" />
        </>
      );
    case "parking":
      return (
        <>
          <path d="M4.4 13.2V2.8h4.2a3.1 3.1 0 0 1 0 6.2H4.4" />
          <path d="M6.9 5.2h1.6a.7.7 0 0 1 0 1.4H6.9" />
        </>
      );
    case "press":
      return (
        <>
          <path d="M3 3.3h10v9.4H3z" />
          <path d="M5 5.5h3.3M5 7.6h6M5 9.7h2.8M10 5.5h1" />
        </>
      );
    case "drink":
      return (
        <>
          <path d="M4.4 2.8h7.2l-.8 5.7a2.8 2.8 0 0 1-5.6 0L4.4 2.8Z" />
          <path d="M5 5.4h6M8 11.3v2M6.4 13.3h3.2" />
        </>
      );
    case "radio":
      return (
        <>
          <path d="M5.1 6h5.8a1.2 1.2 0 0 1 1.2 1.2v5a1.2 1.2 0 0 1-1.2 1.2H5.1a1.2 1.2 0 0 1-1.2-1.2v-5A1.2 1.2 0 0 1 5.1 6Z" />
          <path d="M6.1 6V3.2L10.4 2M6.3 8.2h3.4M6.3 10.2h1.8M10.2 10.1h.1" />
        </>
      );
    case "box":
      return (
        <>
          <path d="m2.6 5.1 5.4-2.5 5.4 2.5L8 7.6 2.6 5.1Z" />
          <path d="M2.6 5.1v5.8L8 13.4l5.4-2.5V5.1M8 7.6v5.8" />
        </>
      );
    case "key":
      return (
        <>
          <circle cx="5.5" cy="10.4" r="2.4" />
          <path d="m7.3 8.6 5.6-5.6M10.8 5.1l1.4 1.4M9.5 6.4l1.4 1.4" />
        </>
      );
    case "ticket":
      return (
        <>
          <path d="M2 5.6V4.2a1.4 1.4 0 0 1 1.4-1.4h9.2a1.4 1.4 0 0 1 1.4 1.4v1.4a1.5 1.5 0 0 0 0 2.8v1.4a1.4 1.4 0 0 1-1.4 1.4H3.4A1.4 1.4 0 0 1 2 11.8v-1.4a1.5 1.5 0 0 0 0-2.8Z" />
          <path d="M8 3.4v9.2" strokeDasharray="1.4 1.4" />
        </>
      );
    case "tshirt":
    case "merch":
    case "merch-pack":
      return (
        <>
          <path d="M3.1 5.1 5.6 3h4.8l2.5 2.1-1.5 2.3-1.3-.7v6.4H5.9V6.7l-1.3.7-1.5-2.3Z" />
          <path d="M6.2 3.2c.4 1 1 1.5 1.8 1.5s1.4-.5 1.8-1.5" />
        </>
      );
    default:
      return (
        <>
          <path d="M3.2 4.8h9.6v8H3.2z" />
          <path d="M5.7 4.8a2.3 2.3 0 0 1 4.6 0M3.9 7h8.2" />
        </>
      );
  }
};
