// checkin-canvas-v3-frames-responsive.jsx
// v3 tablet (two-pane, no third pane). Mobile reuses the v2 sheet frames
// (C2_M01_Mobile / C2_M02_Sheet / C2_M03_In) which are already scanner-free,
// day-aware and bottom-sheet based — exactly the v3 spec.

const C3_T01_Tablet = () => (
  <C3Shell tablet variant="Tablet"
    left={<SearchQueue day="sat" focused={false} selected="noah" order={['noah', 'daan', 'sophie', 'mei', 'emma']} count={5} label="attendees"/>}
    right={<DetailPane pk="noah" day="sat"/>}
  />
);

Object.assign(window, { C3_T01_Tablet });
