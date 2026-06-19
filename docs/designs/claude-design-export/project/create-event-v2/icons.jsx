/* global React */

// SVG icon sprite — kept small, monoline, 1.4px stroke.
// Same visual language as the rest of Attendoor (Events v6).
function IconSprite() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <defs>
        <symbol id="ic-events" viewBox="0 0 16 16">
          <rect x="2.5" y="3.5" width="11" height="10" rx="1.6" fill="none" stroke="currentColor" strokeWidth="1.4" />
          <path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </symbol>
        <symbol id="ic-templates" viewBox="0 0 16 16">
          <rect x="3" y="3" width="10" height="10" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
          <path d="M3 6.5h10M6.5 6.5V13" stroke="currentColor" strokeWidth="1.4" />
        </symbol>
        <symbol id="ic-reports" viewBox="0 0 16 16">
          <path d="M3 13V6M7 13V3.5M11 13V8.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M2 13.5h12" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </symbol>
        <symbol id="ic-members" viewBox="0 0 16 16">
          <circle cx="6" cy="6.5" r="2.4" fill="none" stroke="currentColor" strokeWidth="1.4" />
          <path d="M2 13c.6-2 2.2-3 4-3s3.4 1 4 3" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="11" cy="6" r="1.8" fill="none" stroke="currentColor" strokeWidth="1.4" />
          <path d="M10.2 9.6c1.6 0 3 .9 3.6 2.4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </symbol>
        <symbol id="ic-settings" viewBox="0 0 16 16">
          <circle cx="8" cy="8" r="2" fill="none" stroke="currentColor" strokeWidth="1.4" />
          <path d="M8 1.8v1.6M8 12.6v1.6M3.6 3.6l1.1 1.1M11.3 11.3l1.1 1.1M1.8 8h1.6M12.6 8h1.6M3.6 12.4l1.1-1.1M11.3 4.7l1.1-1.1" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </symbol>
        <symbol id="ic-bell" viewBox="0 0 16 16">
          <path d="M4 11V7.5a4 4 0 1 1 8 0V11l1 1.5H3L4 11Z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M6.5 13.5a1.5 1.5 0 0 0 3 0" fill="none" stroke="currentColor" strokeWidth="1.4" />
        </symbol>
        <symbol id="ic-help" viewBox="0 0 16 16">
          <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.4" />
          <path d="M6.4 6.4a1.6 1.6 0 1 1 2.4 1.4c-.5.3-.8.6-.8 1.2v.4M8 11.4h.01" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </symbol>
        <symbol id="ic-chev" viewBox="0 0 16 16">
          <path d="m6 4 4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </symbol>
        <symbol id="ic-chev-down" viewBox="0 0 16 16">
          <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </symbol>
        <symbol id="ic-plus" viewBox="0 0 16 16">
          <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </symbol>
        <symbol id="ic-dots" viewBox="0 0 16 16">
          <circle cx="4" cy="8" r="1.2" fill="currentColor" />
          <circle cx="8" cy="8" r="1.2" fill="currentColor" />
          <circle cx="12" cy="8" r="1.2" fill="currentColor" />
        </symbol>
        <symbol id="ic-cal" viewBox="0 0 16 16">
          <rect x="2.5" y="3.5" width="11" height="10" rx="1.6" fill="none" stroke="currentColor" strokeWidth="1.3" />
          <path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        </symbol>
        <symbol id="ic-clock" viewBox="0 0 16 16">
          <circle cx="8" cy="8" r="5.6" fill="none" stroke="currentColor" strokeWidth="1.3" />
          <path d="M8 5v3.2l2.2 1.3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        </symbol>
        <symbol id="ic-pin" viewBox="0 0 16 16">
          <path d="M8 14s4.5-4.2 4.5-7.5a4.5 4.5 0 1 0-9 0C3.5 9.8 8 14 8 14Z" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
          <circle cx="8" cy="6.5" r="1.6" fill="none" stroke="currentColor" strokeWidth="1.3" />
        </symbol>
        <symbol id="ic-globe" viewBox="0 0 16 16">
          <circle cx="8" cy="8" r="5.8" fill="none" stroke="currentColor" strokeWidth="1.3" />
          <path d="M2.4 8h11.2M8 2.2c1.8 2 2.7 4 2.7 5.8s-.9 3.8-2.7 5.8M8 2.2c-1.8 2-2.7 4-2.7 5.8s.9 3.8 2.7 5.8" fill="none" stroke="currentColor" strokeWidth="1.3" />
        </symbol>
        <symbol id="ic-image" viewBox="0 0 16 16">
          <rect x="2.5" y="3" width="11" height="10" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
          <circle cx="6" cy="7" r="1.2" fill="none" stroke="currentColor" strokeWidth="1.3" />
          <path d="m3 12 3-3 2.5 2.5L11 9l2.5 2.5" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
        </symbol>
        <symbol id="ic-x" viewBox="0 0 16 16">
          <path d="m4.5 4.5 7 7M11.5 4.5l-7 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </symbol>
        <symbol id="ic-warn" viewBox="0 0 16 16">
          <path d="M8 2.5 14 13H2L8 2.5Z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M8 6.5v3.2M8 11.6v.01" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </symbol>
        <symbol id="ic-info" viewBox="0 0 16 16">
          <circle cx="8" cy="8" r="5.6" fill="none" stroke="currentColor" strokeWidth="1.3" />
          <path d="M8 7v4M8 4.7v.01" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </symbol>
        <symbol id="ic-check" viewBox="0 0 16 16">
          <path d="m3.5 8.5 3 3 6-6.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </symbol>
        <symbol id="ic-circle-check" viewBox="0 0 16 16">
          <circle cx="8" cy="8" r="5.6" fill="none" stroke="currentColor" strokeWidth="1.3" />
          <path d="m5.5 8.2 1.8 1.8L10.7 6.4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </symbol>
        <symbol id="ic-circle" viewBox="0 0 16 16">
          <circle cx="8" cy="8" r="5.6" fill="none" stroke="currentColor" strokeWidth="1.3" />
        </symbol>
        <symbol id="ic-circle-dash" viewBox="0 0 16 16">
          <circle cx="8" cy="8" r="5.6" fill="none" stroke="currentColor" strokeWidth="1.3" strokeDasharray="2 2" />
        </symbol>
        <symbol id="ic-copy" viewBox="0 0 16 16">
          <rect x="5" y="5" width="9" height="9" rx="1.4" fill="none" stroke="currentColor" strokeWidth="1.3" />
          <path d="M11 5V3.5A1.5 1.5 0 0 0 9.5 2H3.5A1.5 1.5 0 0 0 2 3.5v6A1.5 1.5 0 0 0 3.5 11H5" fill="none" stroke="currentColor" strokeWidth="1.3" />
        </symbol>
        <symbol id="ic-arrow-right" viewBox="0 0 16 16">
          <path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </symbol>
        <symbol id="ic-sparkles" viewBox="0 0 16 16">
          <path d="M8 2v3M8 11v3M2 8h3M11 8h3M3.5 3.5l2 2M10.5 10.5l2 2M3.5 12.5l2-2M10.5 5.5l2-2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        </symbol>
        <symbol id="ic-back" viewBox="0 0 16 16">
          <path d="m10 4-4 4 4 4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </symbol>
      </defs>
    </svg>
  );
}

// Inline-icon helper
function Ic({ id, w = 14, h, className, style }) {
  return (
    <svg width={w} height={h ?? w} className={className} style={style} aria-hidden="true">
      <use href={`#${id}`} />
    </svg>
  );
}

window.IconSprite = IconSprite;
window.Ic = Ic;
