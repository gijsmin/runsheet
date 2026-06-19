/* Mount the design canvas with the refined email system + 8 templates. */

const { DesignCanvas, DCSection, DCArtboard } = window;

/* Wraps a template so we can render it inside a fixed mobile-width
   frame for the responsive-preview section. The .is-mobile class
   mirrors the @media (max-width:480px) rules from the root stylesheet. */
const MobilePreview = ({ children }) => (
  <div className="is-mobile" style={{ width: '100%' }}>
    {children}
  </div>
);

function App() {
  return (
    <DesignCanvas
      title="Attendoor — Transactional emails · v2"
      subtitle="Account &amp; auth only · stricter design system · mobile-first"
      bg="#EAEAEE"
    >
      {/* ──────────────────────────────────────────────
          DESIGN SYSTEM
          ────────────────────────────────────────────── */}
      <DCSection
        id="foundations"
        title="Design system"
        subtitle="Tokens and primitives, each with rules + a working demo. Production-portable to React Email, MJML, or hand-rolled tables."
      >
        <DCArtboard id="colors"   label="01 · Colors"             width={500} height={760}><SysColors /></DCArtboard>
        <DCArtboard id="type"     label="02 · Typography"         width={500} height={840}><SysType /></DCArtboard>
        <DCArtboard id="shell"    label="03 · Shell &amp; header" width={500} height={600}><SysShell /></DCArtboard>
        <DCArtboard id="card"     label="04 · Main card"          width={500} height={680}><SysCard /></DCArtboard>
        <DCArtboard id="buttons"  label="05 · Buttons"            width={500} height={520}><SysButtons /></DCArtboard>
        <DCArtboard id="meta"     label="06 · Metadata table"     width={500} height={580}><SysMeta /></DCArtboard>
        <DCArtboard id="callouts" label="07 · Callouts"           width={500} height={620}><SysCallouts /></DCArtboard>
        <DCArtboard id="quiet"    label="08 · Divider · fallback · footer" width={500} height={580}><SysQuiet /></DCArtboard>
        <DCArtboard id="mobile"   label="09 · Mobile rules"       width={500} height={680}><SysMobile /></DCArtboard>
      </DCSection>

      {/* ──────────────────────────────────────────────
          TEMPLATES — account / auth / workspace only
          ────────────────────────────────────────────── */}
      <DCSection
        id="account"
        title="Account &amp; authentication"
        subtitle="Five identity templates. Each pairs a copy + spec sheet with the rendered email."
      >
        <DCArtboard id="invite"  label="10 · Workspace invitation"          width={1020} height={1280}><TplWorkspaceInvite /></DCArtboard>
        <DCArtboard id="welcome" label="11 · Welcome / workspace ready"     width={1020} height={1200}><TplWelcome /></DCArtboard>
        <DCArtboard id="forgot"  label="12 · Forgot password"               width={1020} height={1240}><TplForgotPassword /></DCArtboard>
        <DCArtboard id="changed" label="13 · Password changed"              width={1020} height={1400}><TplPasswordChanged /></DCArtboard>
        <DCArtboard id="verify"  label="14 · Email verification"            width={1020} height={1240}><TplVerifyEmail /></DCArtboard>
      </DCSection>

      <DCSection
        id="workspace"
        title="Workspace &amp; product"
        subtitle="Sign-in convenience and the catch-all account-notification template."
      >
        <DCArtboard id="magic"      label="15 · Magic link sign-in"         width={1020} height={1340}><TplMagicLink /></DCArtboard>
        <DCArtboard id="member"     label="16 · Team member added"          width={1020} height={1200}><TplMemberAdded /></DCArtboard>
        <DCArtboard id="generic"    label="17 · Generic account notification (reusable)" width={1020} height={1400}><TplGenericNotification /></DCArtboard>
      </DCSection>

      {/* ──────────────────────────────────────────────
          MOBILE PREVIEWS — same templates at 360px
          ────────────────────────────────────────────── */}
      <DCSection
        id="mobile-previews"
        title="Mobile previews"
        subtitle="The same templates rendered at 360px wide with the mobile rules from the design system active. Card chrome dissolves into the viewport; CTAs stack full-width; metadata rows reflow."
      >
        <DCArtboard id="m-invite"  label="Workspace invitation · 360px"  width={360} height={840}><MobilePreview><TplWorkspaceInvite /></MobilePreview></DCArtboard>
        <DCArtboard id="m-forgot"  label="Forgot password · 360px"       width={360} height={860}><MobilePreview><TplForgotPassword /></MobilePreview></DCArtboard>
        <DCArtboard id="m-changed" label="Password changed · 360px"      width={360} height={960}><MobilePreview><TplPasswordChanged /></MobilePreview></DCArtboard>
        <DCArtboard id="m-magic"   label="Magic link · 360px"            width={360} height={900}><MobilePreview><TplMagicLink /></MobilePreview></DCArtboard>
        <DCArtboard id="m-verify"  label="Email verification · 360px"    width={360} height={880}><MobilePreview><TplVerifyEmail /></MobilePreview></DCArtboard>
      </DCSection>
    </DesignCanvas>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
