// Tiny inline icon set — stroke-based, 1.5px, lucide-influenced.
// Each icon takes optional size prop (default 16).
const Ic = {};
const _svg = (size, paths, extra = {}) => (
  <svg
    width={size} height={size} viewBox="0 0 24 24"
    fill="none" stroke="currentColor" strokeWidth="1.5"
    strokeLinecap="round" strokeLinejoin="round"
    style={{ flex: '0 0 auto', display: 'inline-block', verticalAlign: 'middle', ...extra }}
  >{paths}</svg>
);

Ic.Plus      = ({ size = 16 }) => _svg(size, <><path d="M12 5v14M5 12h14"/></>);
Ic.Minus     = ({ size = 16 }) => _svg(size, <><path d="M5 12h14"/></>);
Ic.Check     = ({ size = 16 }) => _svg(size, <><path d="M20 6L9 17l-5-5"/></>);
Ic.X         = ({ size = 16 }) => _svg(size, <><path d="M18 6L6 18M6 6l12 12"/></>);
Ic.ChevR     = ({ size = 16 }) => _svg(size, <><path d="M9 6l6 6-6 6"/></>);
Ic.ChevL     = ({ size = 16 }) => _svg(size, <><path d="M15 6l-6 6 6 6"/></>);
Ic.ChevD     = ({ size = 16 }) => _svg(size, <><path d="M6 9l6 6 6-6"/></>);
Ic.ChevU     = ({ size = 16 }) => _svg(size, <><path d="M6 15l6-6 6 6"/></>);
Ic.Cal       = ({ size = 16 }) => _svg(size, <><rect x="3" y="4.5" width="18" height="17" rx="2"/><path d="M16 3v3M8 3v3M3 10h18"/></>);
Ic.Clock     = ({ size = 16 }) => _svg(size, <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>);
Ic.Map       = ({ size = 16 }) => _svg(size, <><path d="M12 21s-7-6.5-7-12a7 7 0 0114 0c0 5.5-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/></>);
Ic.Globe     = ({ size = 16 }) => _svg(size, <><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 010 18M12 3a14 14 0 000 18"/></>);
Ic.Img       = ({ size = 16 }) => _svg(size, <><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="M21 16l-5-5L5 21"/></>);
Ic.Upload    = ({ size = 16 }) => _svg(size, <><path d="M12 16V4M6 10l6-6 6 6M4 20h16"/></>);
Ic.User      = ({ size = 16 }) => _svg(size, <><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0116 0"/></>);
Ic.Users     = ({ size = 16 }) => _svg(size, <><circle cx="9" cy="8" r="3.5"/><path d="M2 21a7 7 0 0114 0M16 4a3.5 3.5 0 010 7M17 21a7 7 0 015-6.7"/></>);
Ic.Star      = ({ size = 16 }) => _svg(size, <><path d="M12 3l2.6 5.6 6 .9-4.3 4.2 1 6L12 17l-5.3 2.7 1-6L3.4 9.5l6-.9z"/></>);
Ic.Mic       = ({ size = 16 }) => _svg(size, <><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/></>);
Ic.Shield    = ({ size = 16 }) => _svg(size, <><path d="M12 3l8 3v6c0 5-3.5 8.5-8 9-4.5-.5-8-4-8-9V6z"/></>);
Ic.News      = ({ size = 16 }) => _svg(size, <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 9h10M7 13h7M7 17h5"/></>);
Ic.Tag       = ({ size = 16 }) => _svg(size, <><path d="M3 12V4h8l10 10-8 8z"/><circle cx="8" cy="8" r="1.5"/></>);
Ic.Ticket    = ({ size = 16 }) => _svg(size, <><path d="M3 9a3 3 0 010 6v3h18v-3a3 3 0 010-6V6H3z"/><path d="M11 6v12" strokeDasharray="2 2"/></>);
Ic.Wrist     = ({ size = 16 }) => _svg(size, <><path d="M5 10a7 7 0 0114 0v4a7 7 0 01-14 0z"/><path d="M8 9v6M16 9v6"/></>);
Ic.Coupon    = ({ size = 16 }) => _svg(size, <><rect x="3" y="6" width="18" height="12" rx="2"/><path d="M9 6v12M14 10l3 4M14 14l3-4"/></>);
Ic.Car       = ({ size = 16 }) => _svg(size, <><path d="M4 13l1.5-5h13L20 13M3 13h18v5h-2v-2H5v2H3z"/><circle cx="7.5" cy="16.5" r="1"/><circle cx="16.5" cy="16.5" r="1"/></>);
Ic.Key       = ({ size = 16 }) => _svg(size, <><circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3M14 9l3 3"/></>);
Ic.Cup       = ({ size = 16 }) => _svg(size, <><path d="M5 8h12v6a4 4 0 01-4 4H9a4 4 0 01-4-4z"/><path d="M17 9h2a2 2 0 010 4h-2"/></>);
Ic.Box       = ({ size = 16 }) => _svg(size, <><path d="M21 8l-9-5-9 5v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v10"/></>);
Ic.Settings  = ({ size = 16 }) => _svg(size, <><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/></>);
Ic.Search    = ({ size = 16 }) => _svg(size, <><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.5-4.5"/></>);
Ic.Trash     = ({ size = 16 }) => _svg(size, <><path d="M3 6h18M8 6V4a1 1 0 011-1h6a1 1 0 011 1v2M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/></>);
Ic.Copy      = ({ size = 16 }) => _svg(size, <><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V4a1 1 0 00-1-1H4a1 1 0 00-1 1v11a1 1 0 001 1h4"/></>);
Ic.Drag      = ({ size = 16 }) => _svg(size, <><circle cx="9" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="18" r="1"/></>);
Ic.Edit      = ({ size = 16 }) => _svg(size, <><path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/></>);
Ic.Info      = ({ size = 16 }) => _svg(size, <><circle cx="12" cy="12" r="9"/><path d="M12 8h.01M11 12h1v5h1"/></>);
Ic.Warn      = ({ size = 16 }) => _svg(size, <><path d="M12 3l10 18H2z"/><path d="M12 10v4M12 17h.01"/></>);
Ic.Sparkle   = ({ size = 16 }) => _svg(size, <><path d="M12 3v5M12 16v5M3 12h5M16 12h5M6 6l3 3M15 15l3 3M6 18l3-3M15 9l3-3"/></>);
Ic.Save      = ({ size = 16 }) => _svg(size, <><path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/><path d="M17 21v-8H7v8M7 3v5h8"/></>);
Ic.Lock      = ({ size = 16 }) => _svg(size, <><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></>);
Ic.Bolt      = ({ size = 16 }) => _svg(size, <><path d="M13 2L4 14h7l-1 8 9-12h-7z"/></>);
Ic.Cog       = Ic.Settings;
Ic.More      = ({ size = 16 }) => _svg(size, <><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></>);
Ic.Filter    = ({ size = 16 }) => _svg(size, <><path d="M3 5h18l-7 9v6l-4-2v-4z"/></>);
Ic.Sun       = ({ size = 16 }) => _svg(size, <><circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.5 5.5l1.5 1.5M17 17l1.5 1.5M5.5 18.5L7 17M17 7l1.5-1.5"/></>);
Ic.Hammer    = ({ size = 16 }) => _svg(size, <><path d="M14 7l5 5-7 7-5-5z"/><path d="M11 4l5 5M9 11l5 5"/></>);
Ic.Plane     = ({ size = 16 }) => _svg(size, <><path d="M21 12l-9 4-3-3-2 1v-3l-4-3 17-5z"/></>);
Ic.Loop      = ({ size = 16 }) => _svg(size, <><path d="M3 12a9 9 0 0115-6.7L21 8M21 12a9 9 0 01-15 6.7L3 16M21 3v5h-5M3 21v-5h5"/></>);
Ic.File      = ({ size = 16 }) => _svg(size, <><path d="M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9z"/><path d="M14 3v6h6"/></>);

window.Ic = Ic;
