/* Attendoor transactional email templates (v2).
   Account & auth only — no event-operation emails.
   Workspace-invite simplified to a meta-only block.
   Two new templates: Magic link sign-in, Team member added.
   Mobile rules live in <style> in the root HTML. */

const Spec = ({ purpose, subject, preheader, layout, copy, cta, fallback, expiry, notes }) => (
  <div className="spec">
    <h4>Spec sheet</h4>
    <dl>
      <dt>Purpose</dt>
      <dd className="muted">{purpose}</dd>

      <dt>Subject line</dt>
      <dd className="mono">{subject}</dd>

      <dt>Preheader</dt>
      <dd className="mono">{preheader}</dd>

      <dt>Layout structure</dt>
      <dd className="muted">{layout}</dd>

      <dt>Final copy</dt>
      <dd className="muted" style={{ whiteSpace: 'pre-line' }}>{copy}</dd>

      <dt>Primary CTA</dt>
      <dd>{cta}</dd>

      {fallback && <><dt>Fallback link</dt><dd className="muted">{fallback}</dd></>}
      {expiry && <><dt>Expiry / security</dt><dd className="muted">{expiry}</dd></>}

      <dt>Implementation notes</dt>
      <dd><ul>{notes.map((n, i) => <li key={i}>{n}</li>)}</ul></dd>
    </dl>
  </div>
);

const EmailFrame = ({ children }) => (
  <div className="em-bg">
    <div className="em-container">
      <div className="em-header">
        <span className="em-logo-mark">A</span>
        <span className="em-logo-word">Attendoor</span>
      </div>
      {children}
      <div className="em-footer">
        <div className="em-foot-brand">Attendoor · Event &amp; guest-list management</div>
        <div className="em-foot-links">
          <a href="#" onClick={e => e.preventDefault()}>Help center</a> ·{" "}
          <a href="#" onClick={e => e.preventDefault()}>Notification settings</a> ·{" "}
          <a href="#" onClick={e => e.preventDefault()}>Privacy</a>
        </div>
        <div className="em-foot-addr">Attendoor B.V. · Keizersgracht 271 · 1016 ED Amsterdam</div>
      </div>
    </div>
  </div>
);

const Pair = ({ spec, children }) => (
  <div className="spec-grid">{spec}<div>{children}</div></div>
);

/* =========================================================
   1 · WORKSPACE INVITATION
   ========================================================= */
const TplWorkspaceInvite = () => (
  <Pair spec={
    <Spec
      purpose="Invite a collaborator to join an existing Attendoor workspace."
      subject="Marcus invited you to Northpoint Studio on Attendoor"
      preheader="Accept to start working together. Expires in 7 days."
      layout="Header → Eyebrow → Title → Subtitle → Metadata (inviter / workspace / role / expiry) → Primary CTA → Fallback link → Muted footer band."
      copy={`Eyebrow: Workspace invitation
Title: You've been invited to Northpoint Studio
Subtitle: Marcus Hale invited you to join their workspace on Attendoor, where you'll plan and run events together.
CTA: Accept invitation
Foot: Not expecting this invitation? You can safely ignore this email — no account will be created.`}
      cta="Accept invitation"
      fallback="https://app.attendoor.com/invite/{token} — included beneath the CTA."
      expiry="7 days. Server should mark consumed on first click."
      notes={[
        "Replace the heavy inviter+arrow figure with a single metadata block — simpler to render across clients.",
        "If invited user has no Attendoor account, route through invite → signup with token preserved.",
        "Render 'Pending' state in the inviter's workspace until clicked or expired.",
        "If <24h remaining, change the expiry row to red text but keep the same template.",
      ]}
    />
  }>
    <EmailFrame>
      <div className="em-card">
        <div className="em-card-body">
          <p className="em-eyebrow accent">Workspace invitation</p>
          <h1 className="em-title">You've been invited to Northpoint Studio</h1>
          <p className="em-subtitle">
            Marcus Hale invited you to join their workspace on Attendoor, where you'll plan and run events together.
          </p>

          <table className="em-meta" role="presentation" cellPadding="0" cellSpacing="0">
            <tbody>
              <tr><td className="k">Invited by</td><td className="v">Marcus Hale · marcus@northpointstudio.com</td></tr>
              <tr><td className="k">Workspace</td><td className="v">Northpoint Studio</td></tr>
              <tr><td className="k">Role</td><td className="v">Member · can create and edit events</td></tr>
              <tr><td className="k">Expires</td><td className="v">Wed, May 23 — 7 days from now</td></tr>
            </tbody>
          </table>

          <div className="em-cta-row">
            <a className="em-btn" href="#" onClick={e => e.preventDefault()}>Accept invitation</a>
          </div>

          <p className="em-fallback">
            Button not working? Copy and paste this link into your browser:<br/>
            <a href="#" onClick={e => e.preventDefault()}>https://app.attendoor.com/invite/n7QH-ax2k-9Wb1?token=8c5f4d2e</a>
          </p>
        </div>
        <div className="em-card-foot">
          Not expecting this invitation? You can safely ignore this email — no account will be created.
        </div>
      </div>
    </EmailFrame>
  </Pair>
);

/* =========================================================
   2 · WELCOME / WORKSPACE READY
   ========================================================= */
const TplWelcome = () => (
  <Pair spec={
    <Spec
      purpose="First email after a workspace is created. Orients the new admin with three small next steps."
      subject="Welcome to Attendoor — your workspace is ready"
      preheader="Three short things to set up before your first event."
      layout="Header → Eyebrow → Title → Subtitle → Numbered three-step checklist → Primary CTA → Closing paragraph."
      copy={`Eyebrow: Welcome
Title: Northpoint Studio is ready, Ellen.
Subtitle: Your workspace is live. Here's the shortest path to your first published event.
Steps: 01 Create your first event · 02 Import a guest list · 03 Invite your team
CTA: Open my workspace
Close: Stuck on something? Reply to this email — it goes straight to a person on our team.`}
      cta="Open my workspace"
      notes={[
        "Send 60 seconds after workspace creation. Feels intentional, not robotic.",
        "Numbered list uses a real <table> (not <ol>) for consistent rendering.",
        "Tone is useful and calm. No 'unlock', 'supercharge', or any scarcity copy.",
        "If the workspace already has events, swap step 01 for 'Set your event template defaults' to remain accurate.",
      ]}
    />
  }>
    <EmailFrame>
      <div className="em-card">
        <div className="em-card-body">
          <p className="em-eyebrow accent">Welcome</p>
          <h1 className="em-title">Northpoint Studio is ready, Ellen.</h1>
          <p className="em-subtitle">
            Your workspace is live. Here's the shortest path to your first published event — most teams get there in under an hour.
          </p>

          <table className="em-checklist" role="presentation" cellPadding="0" cellSpacing="0">
            <tbody>
              <tr>
                <td className="num">01</td>
                <td>
                  <div className="title">Create your first event</div>
                  <p className="desc">Set the venue, capacity and run-of-show. Drafts stay private until you publish.</p>
                </td>
              </tr>
              <tr>
                <td className="num">02</td>
                <td>
                  <div className="title">Import a guest list</div>
                  <p className="desc">Paste a CSV or sync from Google Contacts. We de-duplicate by email automatically.</p>
                </td>
              </tr>
              <tr>
                <td className="num">03</td>
                <td>
                  <div className="title">Invite your team</div>
                  <p className="desc">Members can edit events; viewers can only check guests in at the door.</p>
                </td>
              </tr>
            </tbody>
          </table>

          <div className="em-cta-row">
            <a className="em-btn" href="#" onClick={e => e.preventDefault()}>Open my workspace</a>
          </div>

          <p className="em-p" style={{ fontSize: 13, marginTop: 20 }}>
            Stuck on something? Reply to this email — it goes straight to a person on our team, usually Lina or Devon.
          </p>
        </div>
      </div>
    </EmailFrame>
  </Pair>
);

/* =========================================================
   3 · FORGOT PASSWORD
   ========================================================= */
const TplForgotPassword = () => (
  <Pair spec={
    <Spec
      purpose="Send a single-use password-reset link in response to the user's request."
      subject="Reset your Attendoor password"
      preheader="This link is valid for 30 minutes."
      layout="Header → Eyebrow → Title → Subtitle (with masked email) → Primary CTA → Fallback link → Expiry callout → Security paragraph."
      copy={`Eyebrow: Password reset
Title: Reset your password
Subtitle: We received a request to reset the password for the Attendoor account associated with ellen.m••@attendoor.com.
CTA: Reset password
Callout: This link expires 30 minutes after it was requested.
Security: Didn't ask for a reset? You can safely ignore this email — your password will not change.`}
      cta="Reset password"
      fallback="https://app.attendoor.com/reset/{token} — under the CTA."
      expiry="30 min single-use. Prior tokens invalidated on new request."
      notes={[
        "Always mask the account email — never the full address or display name.",
        "Repeated reset requests inside 60s collapse to one email + a 'too many attempts' line.",
        "Include a link to contact support for users seeing reset emails they didn't request.",
      ]}
    />
  }>
    <EmailFrame>
      <div className="em-card">
        <div className="em-card-body">
          <p className="em-eyebrow">Password reset</p>
          <h1 className="em-title">Reset your password</h1>
          <p className="em-subtitle">
            We received a request to reset the password for the Attendoor account associated with <strong style={{ color: '#18181B', fontWeight: 500 }}>ellen.m••@attendoor.com</strong>. Use the button below to choose a new one.
          </p>

          <div className="em-cta-row">
            <a className="em-btn" href="#" onClick={e => e.preventDefault()}>Reset password</a>
          </div>

          <p className="em-fallback">
            Or copy and paste this link into your browser:<br/>
            <a href="#" onClick={e => e.preventDefault()}>https://app.attendoor.com/reset/4f8e-a91c-2dd7?token=1b9d6c2a5e</a>
          </p>

          <div className="em-callout warn">
            <span className="lbl">Heads up</span>
            This link expires <strong style={{ color: '#6E3B0B', fontWeight: 600 }}>30 minutes</strong> after it was requested, and can only be used once.
          </div>

          <p className="em-p muted" style={{ marginTop: 18 }}>
            Didn't ask for a reset? You can safely ignore this email — your password will not change. If you're seeing repeated reset emails you didn't request, <a href="#" onClick={e => e.preventDefault()} style={{ color: '#5A5A60' }}>contact support</a>.
          </p>
        </div>
      </div>
    </EmailFrame>
  </Pair>
);

/* =========================================================
   4 · PASSWORD CHANGED
   ========================================================= */
const TplPasswordChanged = () => (
  <Pair spec={
    <Spec
      purpose="Confirm that the account password was successfully changed. Security-first."
      subject="Your Attendoor password was changed"
      preheader="If this wasn't you, secure your account now."
      layout="Header → Eyebrow (ok) → Title → Subtitle → Metadata (when / where / device / masked IP) → Warning callout → Destructive primary + secondary CTAs."
      copy={`Eyebrow: Security update
Title: Your password was changed
Subtitle: The password for your Attendoor account was just updated. If you made this change, no further action is needed.
Callout: Wasn't you? Someone may have access to your account. Sign out of every device and start a new reset right away.
CTA: Secure my account · Review sessions`}
      cta="Secure my account (destructive variant)"
      expiry="Sent immediately. Latency budget: < 30s end-to-end."
      notes={[
        "Show city + approximate IP — never raw user-agent strings.",
        "The destructive CTA must route to a forced sign-out + reset flow, not a help page.",
        "Suppress this email if the change was made from the account-recovery flow itself (already user-initiated).",
      ]}
    />
  }>
    <EmailFrame>
      <div className="em-card">
        <div className="em-card-body">
          <p className="em-eyebrow ok">Security update</p>
          <h1 className="em-title">Your password was changed</h1>
          <p className="em-subtitle">
            The password for your Attendoor account was just updated. If you made this change, no further action is needed.
          </p>

          <table className="em-meta" role="presentation" cellPadding="0" cellSpacing="0">
            <tbody>
              <tr><td className="k">Account</td><td className="v">ellen.maas@attendoor.com</td></tr>
              <tr><td className="k">When</td><td className="v">May 16, 2026 at 14:08 CEST</td></tr>
              <tr><td className="k">Where</td><td className="v">Amsterdam, NL <span style={{ color: '#8A8A90' }}>· near previous sign-ins</span></td></tr>
              <tr><td className="k">Device</td><td className="v">MacBook · Chrome</td></tr>
              <tr><td className="k">IP address</td><td className="v mono">81.61.··.42</td></tr>
            </tbody>
          </table>

          <div className="em-callout warn">
            <span className="lbl">Wasn't you?</span>
            Someone may have access to your account. Sign out of every device and start a new reset right away.
          </div>

          <div className="em-cta-row">
            <a className="em-btn danger" href="#" onClick={e => e.preventDefault()}>Secure my account</a>{" "}
            <a className="em-btn secondary" href="#" onClick={e => e.preventDefault()}>Review sessions</a>
          </div>
        </div>
      </div>
    </EmailFrame>
  </Pair>
);

/* =========================================================
   5 · EMAIL VERIFICATION
   ========================================================= */
const TplVerifyEmail = () => (
  <Pair spec={
    <Spec
      purpose="Verify a new sign-up or an updated email address."
      subject="Confirm your email for Attendoor"
      preheader="Use the button below, or enter code 482 109."
      layout="Header → Eyebrow → Title → Subtitle → Primary CTA → 6-digit fallback code → Fallback URL → Expiry note."
      copy={`Eyebrow: Confirm email
Title: Verify your email address
Subtitle: Confirm that ellen.maas@attendoor.com belongs to you so we can finish setting up your account.
CTA: Verify email
Code: 482 109
Note: The link and code both expire 15 minutes from when this email was sent.`}
      cta="Verify email"
      fallback="https://app.attendoor.com/verify?token={token}"
      expiry="15 minutes, single-use, applies to both link and code."
      notes={[
        "Render the code in mono with 0.22em letter-spacing — 0/O and 1/I must read clearly.",
        "Only one of {code, link} needs to succeed; the other is invalidated on success.",
        "If user clicks the link from a different device, ask them to confirm the code on the original device.",
      ]}
    />
  }>
    <EmailFrame>
      <div className="em-card">
        <div className="em-card-body">
          <p className="em-eyebrow accent">Confirm email</p>
          <h1 className="em-title">Verify your email address</h1>
          <p className="em-subtitle">
            Confirm that <strong style={{ color: '#18181B', fontWeight: 500 }}>ellen.maas@attendoor.com</strong> belongs to you so we can finish setting up your account.
          </p>

          <div className="em-cta-row">
            <a className="em-btn" href="#" onClick={e => e.preventDefault()}>Verify email</a>
          </div>

          <div className="em-code">
            <span className="label">Or enter this code</span>
            482 109
          </div>

          <p className="em-fallback">
            Verification link not opening? Paste this URL into your browser:<br/>
            <a href="#" onClick={e => e.preventDefault()}>https://app.attendoor.com/verify?token=2a8f-91cd-77b3</a>
          </p>

          <p className="em-p muted" style={{ marginTop: 16 }}>
            The link and code both expire <strong style={{ color: '#5A5A60', fontWeight: 500 }}>15 minutes</strong> from when this email was sent.
          </p>
        </div>
      </div>
    </EmailFrame>
  </Pair>
);

/* =========================================================
   6 · MAGIC LINK SIGN-IN
   ========================================================= */
const TplMagicLink = () => (
  <Pair spec={
    <Spec
      purpose="Sign a user in to Attendoor without a password, in response to their request."
      subject="Your Attendoor sign-in link"
      preheader="Click to sign in. The link is valid for 10 minutes."
      layout="Header → Eyebrow → Title → Subtitle → Primary CTA → Fallback link → Where-was-this-requested-from metadata → Security paragraph."
      copy={`Eyebrow: Sign-in link
Title: Sign in to Attendoor
Subtitle: Click the button below to sign in as ellen.m••@attendoor.com. The link is single-use and valid for 10 minutes.
CTA: Sign in to Attendoor
Note: If this wasn't you, ignore this email — no one can sign in without clicking the link.`}
      cta="Sign in to Attendoor"
      fallback="https://app.attendoor.com/signin/{token} — beneath the CTA."
      expiry="10 minutes, single-use. Invalidated on successful sign-in."
      notes={[
        "Always include 'requested from' metadata so the user can confirm the origin device/browser.",
        "If geo-IP differs from the user's last 30-day pattern, flag inline ('From an unusual location').",
        "Suppress repeat requests inside 30s — link them to the most recent email.",
        "Never auto-extend expiry — force a new request instead.",
      ]}
    />
  }>
    <EmailFrame>
      <div className="em-card">
        <div className="em-card-body">
          <p className="em-eyebrow accent">Sign-in link</p>
          <h1 className="em-title">Sign in to Attendoor</h1>
          <p className="em-subtitle">
            Click the button below to sign in as <strong style={{ color: '#18181B', fontWeight: 500 }}>ellen.m••@attendoor.com</strong>. The link is single-use and valid for <strong style={{ color: '#18181B', fontWeight: 500 }}>10 minutes</strong>.
          </p>

          <div className="em-cta-row">
            <a className="em-btn" href="#" onClick={e => e.preventDefault()}>Sign in to Attendoor</a>
          </div>

          <p className="em-fallback">
            Button not working? Copy and paste this URL into your browser:<br/>
            <a href="#" onClick={e => e.preventDefault()}>https://app.attendoor.com/signin/p3xQ-7m2K-aZ9d?token=9e1f4c6b80</a>
          </p>

          <table className="em-meta" role="presentation" cellPadding="0" cellSpacing="0">
            <tbody>
              <tr><td className="k">Requested at</td><td className="v">May 16, 2026 at 14:08 CEST</td></tr>
              <tr><td className="k">From</td><td className="v">Amsterdam, NL · iPhone · Safari</td></tr>
              <tr><td className="k">IP address</td><td className="v mono">81.61.··.42</td></tr>
            </tbody>
          </table>

          <p className="em-p muted" style={{ marginTop: 18 }}>
            If this wasn't you, you can safely ignore this email — no one can sign in to your account without clicking the link.
          </p>
        </div>
      </div>
    </EmailFrame>
  </Pair>
);

/* =========================================================
   7 · TEAM MEMBER ADDED
   ========================================================= */
const TplMemberAdded = () => (
  <Pair spec={
    <Spec
      purpose="Notify existing workspace admins when a new member joins or is added."
      subject="Priya Nair joined Northpoint Studio"
      preheader="Added as Member · invited by Marcus Hale."
      layout="Header → Eyebrow → Title → Subtitle → Member metadata block → Primary CTA → Quiet footer link to permissions."
      copy={`Eyebrow: Workspace activity
Title: Priya Nair joined Northpoint Studio
Subtitle: They were invited by Marcus Hale and added as a Member. They can now create and edit events in your workspace.
CTA: Review members
Foot: Manage which roles can do what in workspace settings → Roles & Permissions.`}
      cta="Review members"
      notes={[
        "Send only to workspace admins. Members do not receive this.",
        "Aggregate to one digest per hour if >3 joins occur in a window.",
        "Use the joining member's email and resolved role — not the role from the original invite (which can be edited).",
        "Surface the inviter as a way to attribute responsibility — useful for audit trails.",
      ]}
    />
  }>
    <EmailFrame>
      <div className="em-card">
        <div className="em-card-body">
          <p className="em-eyebrow">Workspace activity</p>
          <h1 className="em-title">Priya Nair joined Northpoint Studio</h1>
          <p className="em-subtitle">
            They were invited by Marcus Hale and added as a Member. They can now create and edit events in your workspace.
          </p>

          <table className="em-meta" role="presentation" cellPadding="0" cellSpacing="0">
            <tbody>
              <tr><td className="k">New member</td><td className="v">Priya Nair · priya@nair.studio</td></tr>
              <tr><td className="k">Role</td><td className="v">Member · can create and edit events</td></tr>
              <tr><td className="k">Invited by</td><td className="v">Marcus Hale</td></tr>
              <tr><td className="k">Joined</td><td className="v">May 16, 2026 at 14:08 CEST</td></tr>
            </tbody>
          </table>

          <div className="em-cta-row">
            <a className="em-btn" href="#" onClick={e => e.preventDefault()}>Review members</a>{" "}
            <a className="em-btn secondary" href="#" onClick={e => e.preventDefault()}>Change role</a>
          </div>
        </div>
        <div className="em-card-foot">
          You receive this because you're a workspace admin. <a href="#" onClick={e => e.preventDefault()}>Manage which admins get notified</a>.
        </div>
      </div>
    </EmailFrame>
  </Pair>
);

/* =========================================================
   8 · GENERIC ACCOUNT NOTIFICATION (template)
   ========================================================= */
const TplGenericNotification = () => (
  <Pair spec={
    <Spec
      purpose="Reusable neutral template for any product or account update that doesn't have its own dedicated email."
      subject="{Event} on Northpoint Studio"
      preheader="{One-line summary of what changed.}"
      layout="Header → Eyebrow → Title → Short message → Optional metadata block → Optional CTA → Quiet footer with manage-notifications link."
      copy={`Eyebrow: {category} — e.g. 'Account · Billing · Workspace activity'
Title: One sentence describing the single change.
Body: One short paragraph of context, no more than two sentences.
Metadata (optional): up to 4 rows of structured detail.
CTA (optional): the next action, if any.
Foot: You receive this because of {reason}. Manage in notification settings.`}
      cta="Open in Attendoor (optional — omit if read-only)"
      notes={[
        "Treat as a layout slot — all five named fields are optional except eyebrow + title.",
        "Use the neutral eyebrow colour (#8A8A90) for general updates, accent for product, ok for confirmations, warn for security exceptions.",
        "Always include the manage-notifications footer link so any one-off notification can be silenced.",
        "Never marketing — if the message is promotional, send it as a separate marketing template, not this one.",
      ]}
    />
  }>
    <EmailFrame>
      <div className="em-card">
        <div className="em-card-body">
          <p className="em-eyebrow">Workspace · billing</p>
          <h1 className="em-title">Your invoice for May is ready</h1>
          <p className="em-subtitle">
            Northpoint Studio's invoice for May 2026 has been finalised. The card on file will be charged on May 28 unless you change the payment method before then.
          </p>

          <table className="em-meta" role="presentation" cellPadding="0" cellSpacing="0">
            <tbody>
              <tr><td className="k">Invoice</td><td className="v mono">ATT-INV-2026-05</td></tr>
              <tr><td className="k">Amount</td><td className="v">€ 248.00 · VAT included</td></tr>
              <tr><td className="k">Billed to</td><td className="v">Northpoint Studio B.V.</td></tr>
              <tr><td className="k">Charge date</td><td className="v">May 28, 2026</td></tr>
            </tbody>
          </table>

          <div className="em-cta-row">
            <a className="em-btn" href="#" onClick={e => e.preventDefault()}>View invoice</a>{" "}
            <a className="em-btn secondary" href="#" onClick={e => e.preventDefault()}>Update payment method</a>
          </div>
        </div>
        <div className="em-card-foot">
          You receive billing emails because you're a workspace admin. <a href="#" onClick={e => e.preventDefault()}>Manage notifications</a>.
        </div>
      </div>
    </EmailFrame>
  </Pair>
);

Object.assign(window, {
  TplWorkspaceInvite, TplWelcome, TplForgotPassword, TplPasswordChanged,
  TplVerifyEmail, TplMagicLink, TplMemberAdded, TplGenericNotification,
});
