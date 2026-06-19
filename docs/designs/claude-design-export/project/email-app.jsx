/* Mount the design canvas with the email design system + 10 templates. */

const { DesignCanvas, DCSection, DCArtboard } = window;

function App() {
  return (
    <DesignCanvas
      title="Attendoor — Transactional emails"
      subtitle="Design system + 10 production-ready templates · email-safe HTML"
      bg="#EAEAEE"
    >
      {/* ──────────────────────────────────────────────
          FOUNDATIONS
          ────────────────────────────────────────────── */}
      <DCSection
        id="foundations"
        title="Foundations"
        subtitle="Tokens, type, spacing and component primitives shared by every template."
      >
        <DCArtboard id="colors"     label="01 · Colors"           width={500} height={680}><SysColors /></DCArtboard>
        <DCArtboard id="type"       label="02 · Typography"       width={500} height={840}><SysType /></DCArtboard>
        <DCArtboard id="spacing"    label="03 · Layout & spacing" width={500} height={460}><SysSpacing /></DCArtboard>
        <DCArtboard id="components" label="04 · Components"       width={500} height={1000}><SysComponents /></DCArtboard>
      </DCSection>

      {/* ──────────────────────────────────────────────
          ACCOUNT TEMPLATES
          ────────────────────────────────────────────── */}
      <DCSection
        id="account"
        title="Account &amp; access"
        subtitle="Onboarding, password handling, and identity verification."
      >
        <DCArtboard id="invite"     label="05 · Workspace invitation"     width={980} height={1260}><TplWorkspaceInvite /></DCArtboard>
        <DCArtboard id="welcome"    label="06 · Welcome"                  width={980} height={1080}><TplWelcome /></DCArtboard>
        <DCArtboard id="forgot"     label="07 · Forgot password"          width={980} height={1100}><TplForgotPassword /></DCArtboard>
        <DCArtboard id="changed"    label="08 · Password reset confirmation" width={980} height={1260}><TplPasswordChanged /></DCArtboard>
        <DCArtboard id="verify"     label="09 · Email verification"       width={980} height={1180}><TplVerifyEmail /></DCArtboard>
      </DCSection>

      {/* ──────────────────────────────────────────────
          EVENT TEMPLATES
          ────────────────────────────────────────────── */}
      <DCSection
        id="event"
        title="Events &amp; attendees"
        subtitle="The transactional moments around running an event in Attendoor."
      >
        <DCArtboard id="event-invite"  label="10 · Event invitation"      width={980} height={1380}><TplEventInvite /></DCArtboard>
        <DCArtboard id="confirmation"  label="11 · Guest confirmation"    width={980} height={1500}><TplGuestConfirmation /></DCArtboard>
        <DCArtboard id="briefing"      label="12 · Briefing available"    width={980} height={1340}><TplBriefingReady /></DCArtboard>
        <DCArtboard id="reminder"      label="13 · Check-in reminder"     width={980} height={1340}><TplCheckinReminder /></DCArtboard>
        <DCArtboard id="notification"  label="14 · Activity notification" width={980} height={1320}><TplNotification /></DCArtboard>
      </DCSection>
    </DesignCanvas>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
