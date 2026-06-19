/* Attendoor email design-system reference tiles (v2).
   One tile per primitive — each with: rules + a live demo
   rendered from the same email classes used by the templates. */

const Tile = ({ name, crumb, desc, children }) => (
  <div className="sys-tile">
    <div className="sys-head">
      <h5>{name}</h5>
      {crumb && <span className="crumb">{crumb}</span>}
    </div>
    {desc && <p className="desc">{desc}</p>}
    {children}
  </div>
);

const Rule = ({ label, children }) => (
  <div className="rule">
    <b>{label}</b> · {children}
  </div>
);

const Swatch = ({ color, name, value }) => (
  <div className="swatch">
    <div className="chip" style={{ background: color }}></div>
    <div className="meta"><b>{name}</b><span>{value}</span></div>
  </div>
);

/* ─── 01 Colors ─────────────────────────────────────────────── */
const SysColors = () => (
  <Tile
    name="Colors"
    crumb="tokens / colors"
    desc="A small, deliberate palette. Surfaces are near-white; text is a true near-black; one indigo accent carries every primary action."
  >
    <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#8A8A90', margin: '4px 0 8px' }}>Surface &amp; text</div>
    <div className="swatches" style={{ marginBottom: 18 }}>
      <Swatch color="#F4F4F5" name="App background" value="#F4F4F5" />
      <Swatch color="#FFFFFF" name="Card surface"   value="#FFFFFF" />
      <Swatch color="#FAFAFB" name="Subtle fill"    value="#FAFAFB" />
      <Swatch color="#18181B" name="Text primary"   value="#18181B" />
      <Swatch color="#5A5A60" name="Text secondary" value="#5A5A60" />
      <Swatch color="#8A8A90" name="Text muted"     value="#8A8A90" />
    </div>

    <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#8A8A90', margin: '4px 0 8px' }}>Accent &amp; state</div>
    <div className="swatches">
      <Swatch color="#5E6AD2" name="Accent"  value="#5E6AD2" />
      <Swatch color="#ECEDFB" name="Accent soft" value="#ECEDFB" />
      <Swatch color="#15824B" name="Success" value="#15824B" />
      <Swatch color="#B05E11" name="Warning" value="#B05E11" />
      <Swatch color="#C8362D" name="Danger"  value="#C8362D" />
      <Swatch color="rgba(15,15,20,0.09)" name="Border" value="0,0,0 / 9%" />
    </div>

    <div style={{ marginTop: 18 }}>
      <Rule label="Dark-mode safety">Do not rely on transparent fills. Use solid hex on surfaces; the indigo accent reads on light + dark UA-applied backgrounds.</Rule>
    </div>
  </Tile>
);

/* ─── 02 Typography ─────────────────────────────────────────── */
const SysType = () => (
  <Tile
    name="Typography"
    crumb="tokens / type"
    desc="Inter for clients that honour webfonts; system fallback otherwise. A flat, modest scale — emails are read, not browsed."
  >
    <div className="type-row">
      <div className="item">
        <div className="name">title · 22 / 600 / -0.018em / 1.25</div>
        <div style={{ fontSize: 22, fontWeight: 600, letterSpacing: '-0.018em', lineHeight: 1.25, color: '#18181B' }}>Reset your password</div>
      </div>
      <div className="item">
        <div className="name">subtitle · 14 / 400 · #5A5A60 / 1.55</div>
        <div style={{ fontSize: 14, color: '#5A5A60', lineHeight: 1.55 }}>We received a request to reset the password for your Attendoor account.</div>
      </div>
      <div className="item">
        <div className="name">body · 14 / 400 / 1.6 — body copy paragraphs</div>
        <div style={{ fontSize: 14, color: '#5A5A60', lineHeight: 1.6 }}>If you weren't expecting this email, you can safely ignore it. Your password won't change.</div>
      </div>
      <div className="item">
        <div className="name">eyebrow · 11 / 600 / 0.06em / uppercase</div>
        <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#4348A8' }}>Password reset</div>
      </div>
      <div className="item">
        <div className="name">caption · 12 / 400 · #8A8A90 / 1.55</div>
        <div style={{ fontSize: 12, color: '#8A8A90', lineHeight: 1.55 }}>This link expires 30 minutes after it was requested.</div>
      </div>
      <div className="item">
        <div className="name">mono · JetBrains Mono 12 — codes, IPs, tokens only</div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: '#5A5A60' }}>482 109 · 81.61.··.42 · ATT-7K4P3Q</div>
      </div>
    </div>

    <div style={{ marginTop: 18 }}>
      <Rule label="Email-safe stack">
        <code>Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif</code>
      </Rule>
      <Rule label="Don't">Set font-size below 12px. Use italic. Use letter-spacing in body copy.</Rule>
    </div>
  </Tile>
);

/* ─── 03 Email shell + header ───────────────────────────────── */
const SysShell = () => (
  <Tile
    name="Email shell &amp; header"
    crumb="components / shell"
    desc="Three-band layout. App-coloured outer page, centred 560 container, minimal lockup in the header. No background images. No two-column tricks."
  >
    <div className="demo-frame">
      <div className="em-bg" style={{ padding: '18px 0 4px' }}>
        <div className="em-container">
          <div className="em-header">
            <span className="em-logo-mark">A</span>
            <span className="em-logo-word">Attendoor</span>
          </div>
          <div className="em-card">
            <div className="em-card-body" style={{ padding: '18px 24px' }}>
              <p className="em-eyebrow accent" style={{ margin: 0 }}>Card content</p>
            </div>
          </div>
        </div>
      </div>
    </div>

    <Rule label="Container">max-width <b>560px</b> on desktop · <b>100%</b> on mobile · <code>margin: 0 auto</code>.</Rule>
    <Rule label="Outer padding"><b>32 / 16</b> top, <b>16</b> sides, <b>40 / 24</b> bottom (desktop / mobile).</Rule>
    <Rule label="Logo mark">22px solid square (<code>#18181B</code>, 6px radius) + <b>Attendoor</b> wordmark. Always left-aligned. Never replace with a hero image.</Rule>
    <Rule label="Avoid">Hero banners, large brand badges, background images, gradients, hero illustrations.</Rule>
  </Tile>
);

/* ─── 04 Main card ──────────────────────────────────────────── */
const SysCard = () => (
  <Tile
    name="Main card"
    crumb="components / card"
    desc="One white surface per email. Subtle 1px border, 12px radius, no shadow. Optional muted footer band for ancillary copy."
  >
    <div className="demo-frame" style={{ padding: 0, background: '#F4F4F5' }}>
      <div style={{ padding: 18 }}>
        <div className="em-card">
          <div className="em-card-body">
            <p className="em-eyebrow accent">Eyebrow</p>
            <h1 className="em-title">Card title goes here</h1>
            <p className="em-subtitle">Subtitle / lede paragraph sits directly below the title and explains the one job this email is doing.</p>
          </div>
          <div className="em-card-foot">
            Ancillary copy — manage settings, secondary disclaimers, alternate paths.
          </div>
        </div>
      </div>
    </div>

    <Rule label="Border + radius"><code>1px solid rgba(15,15,20,0.09)</code> · radius <b>12px</b>.</Rule>
    <Rule label="Body padding"><b>32 × 32 × 28</b> desktop · <b>24 × 20 × 20</b> mobile.</Rule>
    <Rule label="Footer band"><code>#FAFAFB</code> with top border. Use for "didn't expect this?", manage-notifications, or alt-channel hints.</Rule>
    <Rule label="On mobile">Card loses radius and side borders so it spans the full viewport (cleaner on iOS Mail/Gmail mobile).</Rule>
  </Tile>
);

/* ─── 05 Buttons ────────────────────────────────────────────── */
const SysButtons = () => (
  <Tile
    name="Buttons"
    crumb="components / button"
    desc="Three variants only. Always rendered as an <a> with display:inline-block so they stand alone in email clients and become full-width on mobile."
  >
    <div className="btn-grid">
      <a className="em-btn" href="#" onClick={e => e.preventDefault()}>Primary action</a>
      <a className="em-btn secondary" href="#" onClick={e => e.preventDefault()}>Secondary</a>
      <a className="em-btn danger" href="#" onClick={e => e.preventDefault()}>Destructive</a>
    </div>

    <Rule label="Sizing"><b>14px / 500</b>, padding <code>13 × 18</code>, radius <code>8px</code>, line-height <code>1</code>.</Rule>
    <Rule label="Primary">Solid <code>#5E6AD2</code>, white text. Use once per email — the single action you want taken.</Rule>
    <Rule label="Secondary">White background, <code>#18181B</code> text, 14% border. Pairs to the right of a primary CTA.</Rule>
    <Rule label="Destructive">Solid <code>#C8362D</code>. Reserved for "this wasn't me / sign out everywhere" patterns.</Rule>
    <Rule label="Mobile">Both buttons stack and span 100% width with <b>8px</b> spacing.</Rule>
  </Tile>
);

/* ─── 06 Metadata table ─────────────────────────────────────── */
const SysMeta = () => (
  <Tile
    name="Metadata table"
    crumb="components / meta"
    desc="The default way to present structured facts: workspace name, expiry, IP, device, account. A real <table>, not a styled list."
  >
    <div className="demo-frame" style={{ padding: 18, background: '#F4F4F5' }}>
      <table className="em-meta" role="presentation" cellPadding="0" cellSpacing="0">
        <tbody>
          <tr><td className="k">Workspace</td><td className="v">Northpoint Studio</td></tr>
          <tr><td className="k">Role</td><td className="v">Member · can create and edit events</td></tr>
          <tr><td className="k">Expires</td><td className="v">7 days from now</td></tr>
          <tr><td className="k">IP address</td><td className="v mono">81.61.··.42</td></tr>
        </tbody>
      </table>
    </div>

    <Rule label="Container"><code>&lt;table role="presentation"&gt;</code> · subtle border · <b>10px</b> radius · <code>#FAFAFB</code> fill.</Rule>
    <Rule label="Rows"><b>36%</b>-wide key column (label muted) · value column (text primary). Mono only for IPs, ticket refs and codes.</Rule>
    <Rule label="On mobile">Keys stack above values so long values never collide with labels. Achieved via <code>display:block</code> in the media query.</Rule>
  </Tile>
);

/* ─── 07 Callouts (info + warning) ──────────────────────────── */
const SysCallouts = () => (
  <Tile
    name="Callouts"
    crumb="components / callout"
    desc="One-line acknowledgements that sit alongside body copy: heads-ups, expiry text, security notes. Background tint, border, no icons (which fail to render in many clients)."
  >
    <div className="demo-frame" style={{ padding: 18, background: '#F4F4F5' }}>
      <div className="em-callout">
        <span className="lbl">Heads up</span>
        This link expires 30 minutes after it was requested.
      </div>
      <div className="em-callout warn" style={{ marginTop: 10 }}>
        <span className="lbl">Wasn't you?</span>
        Sign out of every device and reset your password right away.
      </div>
      <div className="em-callout ok" style={{ marginTop: 10 }}>
        <span className="lbl">Confirmed</span>
        Your workspace is ready. Most teams publish their first event within the hour.
      </div>
    </div>

    <Rule label="Use">Information-dense notes that earn their own block — expiry, security, confirmation.</Rule>
    <Rule label="Don't">Stack more than two in one email. Use as a hero. Use as a banner.</Rule>
    <Rule label="Tones"><b>Neutral</b> (default) for expiry / context · <b>Warn</b> for security exceptions · <b>OK</b> for confirmations.</Rule>
  </Tile>
);

/* ─── 08 Divider, fallback link, footer ─────────────────────── */
const SysQuiet = () => (
  <Tile
    name="Quiet primitives"
    crumb="components / quiet"
    desc="Divider, fallback URL, and footer — the connective tissue."
  >
    <div className="demo-frame" style={{ padding: 18, background: '#F4F4F5' }}>
      <p className="em-fallback" style={{ margin: 0 }}>
        Button not working? Copy and paste this URL into your browser:<br/>
        <a href="#" onClick={e => e.preventDefault()}>https://app.attendoor.com/invite/n7QH-ax2k-9Wb1?token=8c5f4d2e</a>
      </p>
      <hr className="em-divider" />
      <div className="em-footer" style={{ padding: 0, textAlign: 'left' }}>
        <div className="em-foot-brand">Attendoor · Event &amp; guest-list management</div>
        <div className="em-foot-links" style={{ marginTop: 4, marginLeft: -6 }}>
          <a href="#" onClick={e => e.preventDefault()}>Help center</a>·
          <a href="#" onClick={e => e.preventDefault()}>Notification settings</a>·
          <a href="#" onClick={e => e.preventDefault()}>Privacy</a>
        </div>
        <div className="em-foot-addr">Attendoor B.V. · Keizersgracht 271 · 1016 ED Amsterdam</div>
      </div>
    </div>

    <Rule label="Fallback link">Always include after CTAs that carry a token (invite, reset, verify, magic link). Mono not necessary — wrapping matters more than fixed-width.</Rule>
    <Rule label="Divider"><code>1px solid rgba(15,15,20,0.09)</code> · 24px vertical margin. Use sparingly.</Rule>
    <Rule label="Footer">Brand line · 2–3 settings links · physical address. Total height under 100px. Quiet text (#8A8A90).</Rule>
  </Tile>
);

/* ─── 09 Mobile rules tile ──────────────────────────────────── */
const SysMobile = () => (
  <Tile
    name="Mobile rules"
    crumb="responsive / @media"
    desc="Hard breakpoint at 480px. Below it: lose the card chrome and let the content fill the viewport, stack metadata, and full-width every button."
  >
    <Rule label="Container">Drops to <b>100% width</b>; outer side padding goes to <b>0</b> so the card kisses the viewport edge.</Rule>
    <Rule label="Card"><b>No radius, no side borders</b> on mobile — feels native in Apple Mail / Gmail iOS.</Rule>
    <Rule label="Card body padding"><b>32 × 32 × 28</b> → <b>24 × 20 × 20</b>.</Rule>
    <Rule label="Title"><b>22</b> → <b>20</b>. Subtitle unchanged.</Rule>
    <Rule label="Buttons"><code>display:block; width:100%</code>. Adjacent buttons stack with <b>8px</b> gap, primary on top.</Rule>
    <Rule label="Metadata table">Keys re-flow above values with <code>display:block</code>; row borders preserved.</Rule>
    <Rule label="Long URLs">Wrap with <code>word-break: break-all</code> in fallback link block only.</Rule>
    <Rule label="Tap targets">All actionable elements ≥ <b>44px</b> tall on mobile. Buttons hit 46px after padding.</Rule>
    <Rule label="Minimum width">Designs must hold down to <b>320px</b>. No horizontal scroll under any client.</Rule>
  </Tile>
);

Object.assign(window, {
  SysColors, SysType, SysShell, SysCard, SysButtons,
  SysMeta, SysCallouts, SysQuiet, SysMobile,
});
