/* ============================================================
   Attendoor — Inline lucide-style icons
   Each is a small SVG component, 1.5px stroke.
   ============================================================ */

const I = ({ children, size = 16, stroke = 1.6, ...rest }) =>
  React.createElement(
    "svg",
    {
      xmlns: "http://www.w3.org/2000/svg",
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: stroke,
      strokeLinecap: "round",
      strokeLinejoin: "round",
      "aria-hidden": "true",
      ...rest,
    },
    children
  );

const IconMenu = (p) => (
  <I {...p}>
    <path d="M3 6h18" />
    <path d="M3 12h18" />
    <path d="M3 18h18" />
  </I>
);

const IconClose = (p) => (
  <I {...p}>
    <path d="M18 6 6 18" />
    <path d="M6 6l12 12" />
  </I>
);

const IconArrowRight = (p) => (
  <I {...p}>
    <path d="M5 12h14" />
    <path d="m13 5 7 7-7 7" />
  </I>
);

const IconChevDown = (p) => (
  <I {...p}>
    <path d="m6 9 6 6 6-6" />
  </I>
);

const IconChevRight = (p) => (
  <I {...p}>
    <path d="m9 18 6-6-6-6" />
  </I>
);

const IconCheck = (p) => (
  <I {...p}>
    <path d="M20 6 9 17l-5-5" />
  </I>
);

const IconCheckCircle = (p) => (
  <I {...p}>
    <circle cx="12" cy="12" r="10" />
    <path d="m9 12 2 2 4-4" />
  </I>
);

const IconDot = (p) => (
  <I {...p}>
    <circle cx="12" cy="12" r="3" />
  </I>
);

const IconCalendar = (p) => (
  <I {...p}>
    <rect x="3" y="4" width="18" height="18" rx="2" />
    <path d="M16 2v4" />
    <path d="M8 2v4" />
    <path d="M3 10h18" />
  </I>
);

const IconList = (p) => (
  <I {...p}>
    <path d="M8 6h13" />
    <path d="M8 12h13" />
    <path d="M8 18h13" />
    <path d="M3 6h.01" />
    <path d="M3 12h.01" />
    <path d="M3 18h.01" />
  </I>
);

const IconUsers = (p) => (
  <I {...p}>
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </I>
);

const IconUser = (p) => (
  <I {...p}>
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </I>
);

const IconShield = (p) => (
  <I {...p}>
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
  </I>
);

const IconTicket = (p) => (
  <I {...p}>
    <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2z" />
    <path d="M13 5v2" />
    <path d="M13 17v2" />
    <path d="M13 11v2" />
  </I>
);

const IconQr = (p) => (
  <I {...p}>
    <rect x="3" y="3" width="7" height="7" rx="1" />
    <rect x="14" y="3" width="7" height="7" rx="1" />
    <rect x="3" y="14" width="7" height="7" rx="1" />
    <path d="M14 14h3" />
    <path d="M21 14v3" />
    <path d="M14 17v4" />
    <path d="M17 17v.01" />
    <path d="M21 21v.01" />
    <path d="M17 21h4" />
  </I>
);

const IconClipboard = (p) => (
  <I {...p}>
    <rect x="8" y="3" width="8" height="4" rx="1" />
    <path d="M16 5h2a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2" />
    <path d="M9 14h6" />
    <path d="M9 18h4" />
  </I>
);

const IconFile = (p) => (
  <I {...p}>
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <path d="M14 2v6h6" />
  </I>
);

const IconForm = (p) => (
  <I {...p}>
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <path d="M7 8h10" />
    <path d="M7 12h6" />
    <path d="M7 16h8" />
  </I>
);

const IconBriefcase = (p) => (
  <I {...p}>
    <rect x="2" y="7" width="20" height="14" rx="2" />
    <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
  </I>
);

const IconActivity = (p) => (
  <I {...p}>
    <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
  </I>
);

const IconReport = (p) => (
  <I {...p}>
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <path d="M7 16V9" />
    <path d="M12 16v-4" />
    <path d="M17 16v-7" />
  </I>
);

const IconSearch = (p) => (
  <I {...p}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </I>
);

const IconFilter = (p) => (
  <I {...p}>
    <path d="M3 5h18l-7 9v6l-4-2v-4z" />
  </I>
);

const IconPlus = (p) => (
  <I {...p}>
    <path d="M12 5v14" />
    <path d="M5 12h14" />
  </I>
);

const IconAlert = (p) => (
  <I {...p}>
    <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
    <path d="M12 9v4" />
    <path d="M12 17h.01" />
  </I>
);

const IconLink = (p) => (
  <I {...p}>
    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
  </I>
);

const IconBell = (p) => (
  <I {...p}>
    <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
    <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
  </I>
);

const IconHome = (p) => (
  <I {...p}>
    <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    <path d="M9 22V12h6v10" />
  </I>
);

const IconCar = (p) => (
  <I {...p}>
    <path d="M14 16H9m10 0h3v-3.15a1 1 0 0 0-.84-.99L18 10.85a3 3 0 0 1-1.55-.95l-1.55-1.85a2 2 0 0 0-1.51-.7H6.83a2 2 0 0 0-1.79 1.11L3.7 11.18A2 2 0 0 1 2.6 12.3l-.55.16A1 1 0 0 0 1 13.44V16h2" />
    <circle cx="6.5" cy="16.5" r="2.5" />
    <circle cx="16.5" cy="16.5" r="2.5" />
  </I>
);

const IconFork = (p) => (
  <I {...p}>
    <path d="M11 3v18" />
    <path d="M7 3v6a4 4 0 0 0 4 4" />
    <path d="M15 3v6a4 4 0 0 1-4 4" />
  </I>
);

const IconDoor = (p) => (
  <I {...p}>
    <path d="M4 21V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v16" />
    <path d="M3 21h18" />
    <path d="M14 12h.01" />
  </I>
);

const IconStar = (p) => (
  <I {...p}>
    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 22 12 18.27 5.82 22 7 14.14 2 9.27l6.91-1.01L12 2z" />
  </I>
);

const IconSparkle = (p) => (
  <I {...p}>
    <path d="M12 3v3" />
    <path d="M12 18v3" />
    <path d="M3 12h3" />
    <path d="M18 12h3" />
    <path d="m5.6 5.6 2.1 2.1" />
    <path d="m16.3 16.3 2.1 2.1" />
    <path d="m5.6 18.4 2.1-2.1" />
    <path d="m16.3 7.7 2.1-2.1" />
  </I>
);

const IconLock = (p) => (
  <I {...p}>
    <rect x="3" y="11" width="18" height="11" rx="2" />
    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
  </I>
);

const IconLayers = (p) => (
  <I {...p}>
    <path d="m12 2 9 5-9 5-9-5 9-5z" />
    <path d="m3 12 9 5 9-5" />
    <path d="m3 17 9 5 9-5" />
  </I>
);

const IconBuilding = (p) => (
  <I {...p}>
    <rect x="3" y="3" width="18" height="18" rx="1" />
    <path d="M9 8h.01M9 12h.01M9 16h.01" />
    <path d="M15 8h.01M15 12h.01M15 16h.01" />
  </I>
);

const IconMic = (p) => (
  <I {...p}>
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5 11a7 7 0 0 0 14 0" />
    <path d="M12 18v3" />
    <path d="M8 21h8" />
  </I>
);

const IconHardHat = (p) => (
  <I {...p}>
    <path d="M2 18v-1a4 4 0 0 1 4-4h.5l1.5 3 .5-7h7l.5 7 1.5-3H18a4 4 0 0 1 4 4v1" />
    <path d="M2 18h20" />
  </I>
);

const IconGrid = (p) => (
  <I {...p}>
    <rect x="3" y="3" width="7" height="7" rx="1" />
    <rect x="14" y="3" width="7" height="7" rx="1" />
    <rect x="3" y="14" width="7" height="7" rx="1" />
    <rect x="14" y="14" width="7" height="7" rx="1" />
  </I>
);

const IconLogo = ({ size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <rect width="24" height="24" rx="6" fill="#18181B" />
    <path d="M7 17l4-10h2l4 10h-2.3l-.9-2.5h-3.6L9.3 17H7zm3.9-4.4h2.2L12 9.4l-1.1 3.2z" fill="#fff" />
    <circle cx="17.5" cy="6.5" r="2.4" fill="#5E6AD2" stroke="#18181B" strokeWidth="1.2" />
  </svg>
);

Object.assign(window, {
  I,
  IconMenu, IconClose, IconArrowRight, IconChevDown, IconChevRight,
  IconCheck, IconCheckCircle, IconDot,
  IconCalendar, IconList, IconUsers, IconUser, IconShield, IconTicket, IconQr,
  IconClipboard, IconFile, IconForm, IconBriefcase, IconActivity, IconReport,
  IconSearch, IconFilter, IconPlus, IconAlert, IconLink, IconBell, IconHome,
  IconCar, IconFork, IconDoor, IconStar, IconSparkle, IconLock, IconLayers,
  IconBuilding, IconMic, IconHardHat, IconGrid, IconLogo,
});
