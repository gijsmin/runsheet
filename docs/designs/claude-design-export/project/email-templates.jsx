/* Attendoor transactional email templates.
   Each component renders BOTH the email markup itself (right column)
   and a copy/spec sheet that ships with it (left column). */

const Spec = ({ subject, preheader, purpose, layout, cta, notes }) => (
  <div className="spec">
    <h4>Spec sheet</h4>
    <dl>
      <dt>Purpose</dt>
      <dd className="muted">{purpose}</dd>

      <dt>Subject line</dt>
      <dd className="mono">{subject}</dd>

      <dt>Preheader</dt>
      <dd className="mono">{preheader}</dd>

      <dt>Layout</dt>
      <dd className="muted">{layout}</dd>

      <dt>Primary CTA</dt>
      <dd>{cta}</dd>

      <dt>Implementation notes</dt>
      <dd><ul>{notes.map((n, i) => <li key={i}>{n}</li>)}</ul></dd>
    </dl>
  </div>
);

/* EmailFrame mimics what an email client renders behind the message —
   light app-bg, message centered, header above card, footer below. */
const EmailFrame = ({ children }) => (
  <div className="em-bg">
    <div className="em-container">
      <div className="em-header">
        <span className="em-logo">
          <span className="em-logo-mark">A</span>
          <span className="em-logo-word">Attendoor</span>
        </span>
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
  <div className="spec-grid">
    {spec}
    <div>{children}</div>
  </div>
);

/* =========================================================
   1 · WORKSPACE INVITATION
   ========================================================= */
const TplWorkspaceInvite = () => (
  <Pair spec={
    <Spec
      purpose="Invite a new collaborator to join an existing Attendoor workspace."
      subject="Marcus invited you to Northpoint Studio on Attendoor"
      preheader="Accept to start working together. Expires in 7 days."
      layout="Eyebrow → Title → Inviter card → CTA → Fallback link → Expiry callout."
      cta="Accept invitation"
      notes={[
        "Render inviter avatar from initials when no photo is set.",
        "Token URL must be single-use; mark consumed on click.",
        "If signed-out, route to accept-then-signup flow.",
        "Show expiry warning if <24h left.",
      ]}
    />
  }>
    <EmailFrame>
      <div className="em-card">
        <div className="em-card-body">
          <p className="em-eyebrow accent">Workspace invitation</p>
          <h1 className="em-title">You've been invited to Northpoint Studio</h1>
          <p className="em-subtitle">
            Marcus Hale invited you to join their Attendoor workspace, where you'll help plan and run events together.
          </p>

          <div className="em-figure">
            <div className="em-figure-row">
              <div style={{ width: 40 }}>
                <span className="em-figure-av">MH</span>
              </div>
              <div className="em-figure-body">
                <div className="n1">Marcus Hale</div>
                <div className="n2">marcus@northpointstudio.com</div>
              </div>
              <div className="em-figure-arrow">→</div>
              <div style={{ width: 'auto', paddingLeft: 12, textAlign: 'right' }}>
                <span className="em-ws np">NP</span>
                <span style={{ fontSize: 13.5, fontWeight: 500, color: '#18181B', verticalAlign: 'middle' }}>Northpoint Studio</span>
              </div>
            </div>
          </div>

          <table className="em-meta" role="presentation" cellPadding="0" cellSpacing="0">
            <tbody>
              <tr><td className="k">Role</td><td className="v">Member · can create and edit events</td></tr>
              <tr><td className="k">Members</td><td className="v">14 people, including Lina, Devon, and Priya</td></tr>
              <tr><td className="k">Expires</td><td className="v">Wed, May 23 — 7 days from now</td></tr>
            </tbody>
          </table>

          <div className="em-cta-row">
            <a className="em-btn" href="#" onClick={e => e.preventDefault()}>Accept invitation</a>
          </div>

          <p className="em-fallback">
            If the button doesn't work, copy and paste this link into your browser:<br/>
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
   2 · WELCOME
   ========================================================= */
const TplWelcome = () => (
  <Pair spec={
    <Spec
      purpose="First email after a workspace is created. Orients the new admin."
      subject="Welcome to Attendoor — your workspace is ready"
      preheader="Three things to set up before your first event."
      layout="Eyebrow → Title → Subtitle → Numbered checklist → Primary CTA → Help link."
      cta="Open my workspace"
      notes={[
        "Send 60 seconds after workspace creation to feel intentional, not robotic.",
        "Each checklist row should deep-link into the relevant setting if rendered HTML.",
        "Avoid scarcity / marketing language — this is a setup email.",
      ]}
    />
  }>
    <EmailFrame>
      <div className="em-card">
        <div className="em-card-body">
          <p className="em-eyebrow accent">Welcome</p>
          <h1 className="em-title">Northpoint Studio is ready, Ellen.</h1>
          <p className="em-subtitle">
            Your workspace is live. Most teams get the first event published within an hour — here's the shortest path there.
          </p>

          <table className="em-checklist" role="presentation" cellPadding="0" cellSpacing="0">
            <tbody>
              <tr>
                <td className="num">01</td>
                <td>
                  <div className="title">Create your first event</div>
                  <p className="desc">Set the venue, capacity, and run-of-show. Drafts stay private until you publish.</p>
                </td>
              </tr>
              <tr>
                <td className="num">02</td>
                <td>
                  <div className="title">Import a guest list</div>
                  <p className="desc">Paste a CSV or sync from Google Contacts. We'll de-duplicate by email automatically.</p>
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
      purpose="Sends a single-use reset link in response to the user's request."
      subject="Reset your Attendoor password"
      preheader="The link is valid for 30 minutes."
      layout="Eyebrow → Title → Account preview → CTA → Fallback link → Security callout."
      cta="Reset password"
      notes={[
        "Token must expire in 30 minutes and invalidate prior tokens.",
        "Show masked email for confirmation — never the full account name.",
        "Always include the 'didn't request this' security paragraph.",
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

          <p className="em-p" style={{ fontSize: 12.5, marginTop: 18, color: '#8A8A90' }}>
            Didn't ask for a reset? You can safely ignore this email — your password will not change. If you're seeing repeated reset emails you didn't request, <a href="#" onClick={e => e.preventDefault()} style={{ color: '#5A5A60' }}>contact support</a>.
          </p>
        </div>
      </div>
    </EmailFrame>
  </Pair>
);

/* =========================================================
   4 · PASSWORD RESET CONFIRMATION
   ========================================================= */
const TplPasswordChanged = () => (
  <Pair spec={
    <Spec
      purpose="Notifies the user that their password was successfully changed."
      subject="Your Attendoor password was changed"
      preheader="If this wasn't you, secure your account now."
      layout="Eyebrow → Title → Subtitle → Where/when metadata block → Secondary destructive CTA."
      cta="This wasn't me · secure my account"
      notes={[
        "Send immediately — this is a security email, latency matters.",
        "Include city + approximate IP, never raw user-agent strings.",
        "CTA routes to a forced-signout + reset flow, not a help page.",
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
              <tr><td className="k">Device</td><td className="v">MacBook Pro · Chrome 134</td></tr>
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
      purpose="Confirms a new sign-up or an updated email address. Offers both a one-tap link and a fallback 6-digit code."
      subject="Confirm your email for Attendoor"
      preheader="Use the button below, or enter code 482 109."
      layout="Eyebrow → Title → Subtitle → CTA → 6-digit code (fallback) → Expiry callout."
      cta="Verify email"
      notes={[
        "Code: 6 digits, expires in 15 minutes, single-use.",
        "Render code with monospace + 0.22em letter-spacing so 0/O and 1/I read clearly.",
        "Only one of {code, link} needs to succeed.",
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

          <div className="em-callout">
            <span className="lbl">Heads up</span>
            The link and code both expire <strong style={{ color: '#18181B', fontWeight: 500 }}>15 minutes</strong> from when this email was sent.
          </div>
        </div>
      </div>
    </EmailFrame>
  </Pair>
);

/* =========================================================
   6 · EVENT INVITATION
   ========================================================= */
const TplEventInvite = () => (
  <Pair spec={
    <Spec
      purpose="An invited guest receives the event invitation with RSVP."
      subject="You're invited: Northpoint Fall Summit · Oct 18"
      preheader="An evening of talks and dinner at De Hallen. RSVP by Oct 12."
      layout="Eyebrow → Title → Subtitle → Event metadata → RSVP buttons (accept/decline) → Add-to-calendar hint."
      cta="Accept invitation"
      notes={[
        "Render two RSVP states inline (accept primary, decline secondary).",
        "Calendar attachment (.ics) generated server-side and added to the email's mixed-multipart.",
        "Localise date/time using the guest's stored timezone.",
      ]}
    />
  }>
    <EmailFrame>
      <div className="em-card">
        <div className="em-card-body">
          <p className="em-eyebrow accent">Event invitation</p>
          <h1 className="em-title">You're invited: Northpoint Fall Summit</h1>
          <p className="em-subtitle">
            <strong style={{ color: '#18181B', fontWeight: 500 }}>Marcus Hale</strong> at Northpoint Studio invited you to an evening of short talks and a seated dinner at De Hallen.
          </p>

          <table className="em-meta" role="presentation" cellPadding="0" cellSpacing="0">
            <tbody>
              <tr><td className="k">Date</td><td className="v">Saturday, October 18, 2026</td></tr>
              <tr><td className="k">Doors</td><td className="v">18:30 · Programme starts 19:00</td></tr>
              <tr><td className="k">Venue</td><td className="v">De Hallen — Hannie Dankbaarpassage 47<br/><span style={{ color: '#8A8A90' }}>1053 RT Amsterdam</span></td></tr>
              <tr><td className="k">Dress code</td><td className="v">Smart casual · no tie required</td></tr>
              <tr><td className="k">Plus-one</td><td className="v">Yes — you may bring one guest</td></tr>
              <tr><td className="k">RSVP by</td><td className="v">Monday, October 12 — 23:59 CEST</td></tr>
            </tbody>
          </table>

          <div className="em-cta-row">
            <a className="em-btn" href="#" onClick={e => e.preventDefault()}>Accept invitation</a>{" "}
            <a className="em-btn secondary" href="#" onClick={e => e.preventDefault()}>Decline</a>
          </div>

          <p className="em-p" style={{ fontSize: 12.5, color: '#8A8A90', marginTop: 18 }}>
            Need to update your dietary preferences or +1 details later? You can change your RSVP any time before October 12.
          </p>
        </div>
        <div className="em-card-foot">
          A calendar invite is attached to this email. <a href="#" onClick={e => e.preventDefault()}>Add to Google Calendar</a> · <a href="#" onClick={e => e.preventDefault()}>Add to Apple Calendar</a>
        </div>
      </div>
    </EmailFrame>
  </Pair>
);

/* =========================================================
   7 · GUEST CONFIRMATION
   ========================================================= */
const TplGuestConfirmation = () => (
  <Pair spec={
    <Spec
      purpose="Confirms a guest's RSVP and gives them their entry credentials."
      subject="You're confirmed for Northpoint Fall Summit"
      preheader="Bring this email — your QR is at the bottom."
      layout="Eyebrow → Title → Event metadata → QR / reference tile → CTA (View ticket) → Calendar links."
      cta="View my ticket"
      notes={[
        "QR encodes the guest's check-in token; rotate on RSVP change.",
        "Order/reference uses prefix ATT- followed by 6 chars base32, no I/O/0/1.",
        "Sent immediately on RSVP accept; superseded if attendee changes their answer.",
      ]}
    />
  }>
    <EmailFrame>
      <div className="em-card">
        <div className="em-card-body">
          <p className="em-eyebrow ok">You're on the list</p>
          <h1 className="em-title">Your spot is confirmed</h1>
          <p className="em-subtitle">
            Thanks for the RSVP — we'll see you at Northpoint Fall Summit. Save this email; you'll need the QR below to check in.
          </p>

          <table className="em-meta" role="presentation" cellPadding="0" cellSpacing="0">
            <tbody>
              <tr><td className="k">Event</td><td className="v">Northpoint Fall Summit</td></tr>
              <tr><td className="k">When</td><td className="v">Sat, Oct 18 · doors 18:30</td></tr>
              <tr><td className="k">Where</td><td className="v">De Hallen, Amsterdam</td></tr>
              <tr><td className="k">Ticket</td><td className="v">General admission + dinner</td></tr>
              <tr><td className="k">Guests</td><td className="v">You + 1 plus-one (name pending)</td></tr>
              <tr><td className="k">Dietary</td><td className="v">Vegetarian · no nuts</td></tr>
            </tbody>
          </table>

          <div className="em-tile">
            <div className="qr" role="img" aria-label="Check-in QR code"></div>
            <div className="ref">ATT-7K4P3Q · ellen.maas@attendoor.com</div>
          </div>

          <div className="em-cta-row">
            <a className="em-btn" href="#" onClick={e => e.preventDefault()}>View my ticket</a>{" "}
            <a className="em-btn secondary" href="#" onClick={e => e.preventDefault()}>Add +1 details</a>
          </div>
        </div>
        <div className="em-card-foot">
          Plans changed? <a href="#" onClick={e => e.preventDefault()}>Update your RSVP</a> before Oct 12 — after that, please contact the organiser.
        </div>
      </div>
    </EmailFrame>
  </Pair>
);

/* =========================================================
   8 · BRIEFING AVAILABLE
   ========================================================= */
const TplBriefingReady = () => (
  <Pair spec={
    <Spec
      purpose="Tells the event owner that their pre-event briefing has been compiled."
      subject="Your briefing for Northpoint Fall Summit is ready"
      preheader="184 confirmed · 12 VIP · 6 dietary notes."
      layout="Eyebrow → Title → Subtitle → 3-cell stat row → Compact activity preview → Primary CTA."
      cta="Open the briefing"
      notes={[
        "Auto-generated 24h before doors open.",
        "Stat values are at-time-of-send; brief itself updates live in-app.",
        "Suppress for events with fewer than 5 attendees.",
      ]}
    />
  }>
    <EmailFrame>
      <div className="em-card">
        <div className="em-card-body">
          <p className="em-eyebrow accent">Briefing ready</p>
          <h1 className="em-title">Your event briefing is ready</h1>
          <p className="em-subtitle">
            Northpoint Fall Summit is in 24 hours. The full attendee list, dietary notes, and run-of-show have been compiled below — open the briefing to make any last edits before doors open.
          </p>

          <table className="em-stats" role="presentation" cellPadding="0" cellSpacing="0">
            <tbody>
              <tr>
                <td><span className="num">184</span><span className="lab">Confirmed</span></td>
                <td><span className="num">12</span><span className="lab">VIP</span></td>
                <td><span className="num">6</span><span className="lab">Dietary</span></td>
              </tr>
            </tbody>
          </table>

          <div className="em-activity">
            <div className="em-activity-row">
              <strong>+18 new RSVPs</strong> since yesterday's preview.
              <span className="when">Latest: Priya Nair, 3 minutes ago</span>
            </div>
            <div className="em-activity-row">
              <strong>4 attendees flagged for follow-up</strong> — dietary unconfirmed.
              <span className="when">Reach out via briefing → guests</span>
            </div>
            <div className="em-activity-row">
              <strong>Run-of-show finalised</strong> by Devon Wright.
              <span className="when">Yesterday at 17:22</span>
            </div>
          </div>

          <div className="em-cta-row">
            <a className="em-btn" href="#" onClick={e => e.preventDefault()}>Open the briefing</a>{" "}
            <a className="em-btn secondary" href="#" onClick={e => e.preventDefault()}>Export PDF</a>
          </div>

          <p className="em-p" style={{ fontSize: 12.5, color: '#8A8A90', marginTop: 18 }}>
            The briefing updates automatically as RSVPs change. This email is a snapshot from {' '}
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5 }}>May 16, 18:00 CEST</span>.
          </p>
        </div>
      </div>
    </EmailFrame>
  </Pair>
);

/* =========================================================
   9 · CHECK-IN REMINDER (sent to attendees)
   ========================================================= */
const TplCheckinReminder = () => (
  <Pair spec={
    <Spec
      purpose="Practical day-before reminder to confirmed guests."
      subject="Tomorrow: Northpoint Fall Summit · doors 18:30"
      preheader="Bring your QR — and arrive a little early."
      layout="Eyebrow → Title → 2-line subtitle → Numbered reminders → Travel callout → CTA (open ticket)."
      cta="Open my ticket"
      notes={[
        "Send 24h before doors, in the attendee's local timezone.",
        "Weather/travel callout only when the venue is outdoors or weather > threshold change.",
        "If the user has the iOS app, deep-link to the wallet pass instead of /ticket.",
      ]}
    />
  }>
    <EmailFrame>
      <div className="em-card">
        <div className="em-card-body">
          <p className="em-eyebrow warn">24 hours to go</p>
          <h1 className="em-title">See you tomorrow at the Fall Summit</h1>
          <p className="em-subtitle">
            Saturday, October 18 · doors open <strong style={{ color: '#18181B', fontWeight: 500 }}>18:30</strong> at De Hallen, Amsterdam.
          </p>

          <table className="em-checklist" role="presentation" cellPadding="0" cellSpacing="0">
            <tbody>
              <tr>
                <td className="num">01</td>
                <td>
                  <div className="title">Bring the QR from your confirmation email</div>
                  <p className="desc">Screenshot it or save it offline — venue Wi-Fi is patchy.</p>
                </td>
              </tr>
              <tr>
                <td className="num">02</td>
                <td>
                  <div className="title">Arrive 30 minutes early</div>
                  <p className="desc">Coat check and welcome drinks open at 18:30; seats fill quickly by 18:55.</p>
                </td>
              </tr>
              <tr>
                <td className="num">03</td>
                <td>
                  <div className="title">Confirm your +1 by tonight</div>
                  <p className="desc">Unnamed plus-ones won't be on the door list after midnight.</p>
                </td>
              </tr>
            </tbody>
          </table>

          <div className="em-callout">
            <span className="lbl">Getting there</span>
            Tram 7 (Bilderdijkstraat) and Tram 17 (Ten Katestraat) both stop two minutes from the entrance. Parking on Bellamyplein is paid until 23:00.
          </div>

          <div className="em-cta-row">
            <a className="em-btn" href="#" onClick={e => e.preventDefault()}>Open my ticket</a>{" "}
            <a className="em-btn secondary" href="#" onClick={e => e.preventDefault()}>View venue map</a>
          </div>
        </div>
      </div>
    </EmailFrame>
  </Pair>
);

/* =========================================================
   10 · GENERIC NOTIFICATION
   ========================================================= */
const TplNotification = () => (
  <Pair spec={
    <Spec
      purpose="Catch-all template for in-app activity: mentions, assignments, list changes."
      subject="Marcus added 12 attendees to Northpoint Fall Summit"
      preheader="Plus 3 dietary changes and 1 cancellation since yesterday."
      layout="Eyebrow → Title → Activity list → CTA → Quiet 'manage notifications' footer link."
      cta="View changes"
      notes={[
        "Batch up to 8 activity items per email; truncate with 'N more' link.",
        "Eyebrow + title come from the most-significant single action.",
        "Always link to per-event notification settings in the footer.",
      ]}
    />
  }>
    <EmailFrame>
      <div className="em-card">
        <div className="em-card-body">
          <p className="em-eyebrow">Activity digest</p>
          <h1 className="em-title">5 updates on Northpoint Fall Summit</h1>
          <p className="em-subtitle">
            Here's what changed in your events since yesterday. Anything urgent will continue to be sent on its own.
          </p>

          <div className="em-activity">
            <div className="em-activity-row">
              <strong>Marcus Hale</strong> added 12 attendees from the import queue.
              <span className="when">2 hours ago · Northpoint Fall Summit</span>
            </div>
            <div className="em-activity-row">
              <strong>Priya Nair</strong> mentioned you on the run-of-show:<br/>
              <span style={{ color: '#5A5A60' }}>"@ellen — should the panel start at 19:30 or 19:45?"</span>
              <span className="when">4 hours ago</span>
            </div>
            <div className="em-activity-row">
              <strong>Capacity threshold reached</strong> — Northpoint Fall Summit is 92% full.
              <span className="when">Yesterday at 22:14</span>
            </div>
            <div className="em-activity-row">
              <strong>3 dietary notes</strong> updated by attendees.
              <span className="when">Yesterday</span>
            </div>
            <div className="em-activity-row">
              <strong>1 cancellation</strong> — Jonas Berg cancelled with 6 days notice.
              <span className="when">Yesterday at 09:08</span>
            </div>
          </div>

          <div className="em-cta-row">
            <a className="em-btn" href="#" onClick={e => e.preventDefault()}>View changes</a>
          </div>
        </div>
        <div className="em-card-foot">
          You're receiving this because you own this event. <a href="#" onClick={e => e.preventDefault()}>Change which updates you get by email</a>.
        </div>
      </div>
    </EmailFrame>
  </Pair>
);

Object.assign(window, {
  TplWorkspaceInvite,
  TplWelcome,
  TplForgotPassword,
  TplPasswordChanged,
  TplVerifyEmail,
  TplEventInvite,
  TplGuestConfirmation,
  TplBriefingReady,
  TplCheckinReminder,
  TplNotification,
});
