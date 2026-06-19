/* Attendoor email design-system showcase tiles.
   Plain visual reference — these are NOT the email markup itself, just
   the documented foundations. */

const Swatch = ({ color, name, value, dark }) => (
  <div className="swatch">
    <div className="chip" style={{ background: color, borderColor: dark ? "rgba(255,255,255,0.08)" : undefined }}></div>
    <div className="lab"><b>{name}</b><span>{value}</span></div>
  </div>
);

const SysColors = () => (
  <div className="sys-tile">
    <h5>Surfaces &amp; text</h5>
    <div className="row" style={{ marginBottom: 18 }}>
      <Swatch color="#F4F4F5" name="App background" value="#F4F4F5" />
      <Swatch color="#FFFFFF" name="Card surface"   value="#FFFFFF" />
      <Swatch color="#FAFAFB" name="Subtle surface" value="#FAFAFB" />
      <Swatch color="#18181B" name="Text primary"   value="#18181B" dark />
      <Swatch color="#5A5A60" name="Text secondary" value="#5A5A60" dark />
      <Swatch color="#8A8A90" name="Text muted"     value="#8A8A90" />
    </div>
    <h5 style={{ marginTop: 8 }}>Accent &amp; state</h5>
    <div className="row">
      <Swatch color="#5E6AD2" name="Accent"  value="#5E6AD2" dark />
      <Swatch color="#ECEDFB" name="Accent soft" value="#ECEDFB" />
      <Swatch color="#15824B" name="Success" value="#15824B" dark />
      <Swatch color="#B05E11" name="Warning" value="#B05E11" dark />
      <Swatch color="#C8362D" name="Danger"  value="#C8362D" dark />
      <Swatch color="rgba(15,15,20,0.09)" name="Border" value="0,0,0 / 9%" />
    </div>
  </div>
);

const SysType = () => (
  <div className="sys-tile">
    <h5>Typography</h5>
    <div className="type-row">
      <div className="item">
        <div className="name">Title · 22 / 600 / -0.018em</div>
        <div className="sample" style={{ fontSize: 22, fontWeight: 600, letterSpacing: "-0.018em", lineHeight: 1.25 }}>Your event briefing is ready</div>
      </div>
      <div className="item">
        <div className="name">Subtitle · 14 / 400 · #5A5A60</div>
        <div className="sample" style={{ fontSize: 14, color: "#5A5A60", lineHeight: 1.55 }}>Northpoint Fall Summit · Oct 18, 2026 · 184 attendees confirmed.</div>
      </div>
      <div className="item">
        <div className="name">Body · 14 / 400 / 1.6</div>
        <div className="sample" style={{ fontSize: 14, color: "#5A5A60", lineHeight: 1.6 }}>The full guest list, dietary notes, and run-of-show have been compiled. Open the briefing to make any last edits before doors open.</div>
      </div>
      <div className="item">
        <div className="name">Eyebrow · 11 / 600 / uppercase · 0.06em</div>
        <div className="sample" style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", color: "#4348A8" }}>Workspace invitation</div>
      </div>
      <div className="item">
        <div className="name">Caption / metadata · 12 / 400 · #8A8A90</div>
        <div className="sample" style={{ fontSize: 12, color: "#8A8A90", lineHeight: 1.55 }}>This link expires 30 minutes after it was requested.</div>
      </div>
      <div className="item">
        <div className="name">Mono · JetBrains Mono 12</div>
        <div className="sample" style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "#5A5A60" }}>ORD-104 · 5E6AD2 · 81.61.··.42</div>
      </div>
    </div>
    <div style={{ marginTop: 18, fontSize: 12, color: "#8A8A90", lineHeight: 1.55 }}>
      <b style={{ color: "#5A5A60", fontWeight: 500 }}>Email-safe stack:</b><br/>
      <span style={{ fontFamily: "var(--font-mono)", fontSize: 11 }}>Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif</span>
      <br/><br/>
      Inter is referenced for clients that support webfonts (Apple Mail, iOS). System fallbacks render identically tuned for clients that don't (Outlook, Gmail web).
    </div>
  </div>
);

const SysSpacing = () => (
  <div className="sys-tile">
    <h5>Layout, spacing &amp; radius</h5>
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, fontSize: 12.5, color: "#5A5A60" }}>
      <div>
        <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", color: "#8A8A90", marginBottom: 6 }}>Container</div>
        <div>Max-width <b style={{ color: "#18181B", fontWeight: 500 }}>560px</b> (640 with hero)</div>
        <div>Outer pad <b style={{ color: "#18181B", fontWeight: 500 }}>32 / 16</b> desktop · mobile</div>
        <div>Card pad <b style={{ color: "#18181B", fontWeight: 500 }}>32 / 24</b> desktop · mobile</div>
      </div>
      <div>
        <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", color: "#8A8A90", marginBottom: 6 }}>Radius</div>
        <div>Card <b style={{ color: "#18181B", fontWeight: 500 }}>12</b></div>
        <div>Block / meta <b style={{ color: "#18181B", fontWeight: 500 }}>10</b></div>
        <div>Button / chip <b style={{ color: "#18181B", fontWeight: 500 }}>8</b></div>
      </div>
      <div>
        <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", color: "#8A8A90", marginBottom: 6 }}>Spacing scale</div>
        <div>4 · 8 · 12 · 16 · 20 · 24 · 32 · 40</div>
      </div>
      <div>
        <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", color: "#8A8A90", marginBottom: 6 }}>Mobile rules</div>
        <div>Single column under 480 CSS px</div>
        <div>Body padding drops to 16</div>
        <div>CTA spans 100% width</div>
      </div>
    </div>
    <div style={{ marginTop: 18, padding: 14, background: "#FAFAFB", border: "1px solid rgba(15,15,20,0.06)", borderRadius: 9, fontSize: 12, color: "#5A5A60", lineHeight: 1.55 }}>
      <b style={{ color: "#18181B", fontWeight: 500 }}>Email client guardrails:</b> tables for layout, no box-shadow, no CSS grid, no absolute positioning, no JS, no hover-only state. All decoration is borders, background fills and spacing.
    </div>
  </div>
);

const SysComponents = () => (
  <div className="sys-tile">
    <h5>Components</h5>
    <div className="comp-stack">

      {/* Buttons */}
      <div>
        <div className="comp-label">Buttons</div>
        <a className="em-btn" href="#" onClick={e => e.preventDefault()}>Primary action</a>{" "}
        <a className="em-btn secondary" href="#" onClick={e => e.preventDefault()}>Secondary</a>{" "}
        <a className="em-btn danger" href="#" onClick={e => e.preventDefault()}>Destructive</a>
      </div>

      {/* Metadata block */}
      <div>
        <div className="comp-label">Metadata block</div>
        <table className="em-meta" role="presentation" cellPadding="0" cellSpacing="0">
          <tbody>
            <tr><td className="k">Workspace</td><td className="v">Northpoint Studio</td></tr>
            <tr><td className="k">Role</td><td className="v">Member · can edit events</td></tr>
            <tr><td className="k">Expires</td><td className="v">7 days from now</td></tr>
          </tbody>
        </table>
      </div>

      {/* Callout */}
      <div>
        <div className="comp-label">Callouts</div>
        <div className="em-callout"><span className="lbl">Heads up</span>This link expires 30 minutes after it was requested.</div>
        <div className="em-callout warn" style={{ marginTop: 10 }}><span className="lbl">Security</span>If this wasn't you, secure your account immediately.</div>
      </div>

      {/* Divider */}
      <div>
        <div className="comp-label">Divider</div>
        <hr className="em-divider" />
      </div>

      {/* Fallback link */}
      <div>
        <div className="comp-label">Fallback link</div>
        <p className="em-fallback" style={{ margin: 0 }}>
          Button not working? Copy and paste this URL into your browser:<br/>
          <a href="#" onClick={e => e.preventDefault()}>https://app.attendoor.com/invite/n7QH-ax2k-9Wb1?token=8c5f4d2e</a>
        </p>
      </div>

      {/* Footer */}
      <div>
        <div className="comp-label">Footer</div>
        <div className="em-footer" style={{ padding: "12px 0 0" }}>
          <div className="em-foot-brand">Attendoor · Event &amp; guest-list management</div>
          <div className="em-foot-links">
            <a href="#" onClick={e => e.preventDefault()}>Help center</a>·
            <a href="#" onClick={e => e.preventDefault()}>Notification settings</a>·
            <a href="#" onClick={e => e.preventDefault()}>Privacy</a>
          </div>
          <div className="em-foot-addr">Attendoor B.V. · Keizersgracht 271 · 1016 ED Amsterdam</div>
        </div>
      </div>

    </div>
  </div>
);

Object.assign(window, { SysColors, SysType, SysSpacing, SysComponents });
