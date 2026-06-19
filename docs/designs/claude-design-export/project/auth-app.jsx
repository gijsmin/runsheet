/* Attendoor — interactive auth prototype.
   Single full-page layout, state switcher in a floating panel. */

const { useState, useEffect, useMemo, useRef, Fragment } = React;

/* =========================================================================
   ICONS — small inline SVGs to match existing system
   ========================================================================= */
const I = {
  mail: (p) => <svg {...p} viewBox="0 0 16 16" fill="none"><rect x="2" y="3.5" width="12" height="9" rx="1.5" stroke="currentColor" strokeWidth="1.4"/><path d="m2.5 4.5 5.5 4 5.5-4" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"/></svg>,
  lock: (p) => <svg {...p} viewBox="0 0 16 16" fill="none"><rect x="3" y="7" width="10" height="7" rx="1.4" stroke="currentColor" strokeWidth="1.4"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" stroke="currentColor" strokeWidth="1.4"/></svg>,
  spark: (p) => <svg {...p} viewBox="0 0 16 16" fill="none"><path d="M8 2v3M8 11v3M2 8h3M11 8h3M3.6 3.6l2 2M10.4 10.4l2 2M3.6 12.4l2-2M10.4 5.6l2-2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/></svg>,
  google: (p) => <svg {...p} viewBox="0 0 18 18"><path d="M17.64 9.205c0-.639-.057-1.252-.164-1.841H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.258h2.908c1.702-1.567 2.684-3.875 2.684-6.614Z" fill="#4285F4"/><path d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18Z" fill="#34A853"/><path d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332Z" fill="#FBBC05"/><path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58Z" fill="#EA4335"/></svg>,
  search: (p) => <svg {...p} viewBox="0 0 16 16" fill="none"><circle cx="7" cy="7" r="4" stroke="currentColor" strokeWidth="1.5"/><path d="m10 10 3.2 3.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>,
  chev: (p) => <svg {...p} viewBox="0 0 16 16" fill="none"><path d="m6 4 4 4-4 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/></svg>,
  chevl: (p) => <svg {...p} viewBox="0 0 16 16" fill="none"><path d="m10 4-4 4 4 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/></svg>,
  chevd: (p) => <svg {...p} viewBox="0 0 16 16" fill="none"><path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/></svg>,
  check: (p) => <svg {...p} viewBox="0 0 16 16" fill="none"><path d="m3.5 8 3 3 6-6.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  eye: (p) => <svg {...p} viewBox="0 0 16 16" fill="none"><path d="M1.5 8s2.4-4.5 6.5-4.5S14.5 8 14.5 8 12.1 12.5 8 12.5 1.5 8 1.5 8Z" stroke="currentColor" strokeWidth="1.3"/><circle cx="8" cy="8" r="1.8" stroke="currentColor" strokeWidth="1.3"/></svg>,
  eyeoff: (p) => <svg {...p} viewBox="0 0 16 16" fill="none"><path d="M2 8s2.4-4.5 6-4.5c1.4 0 2.6.5 3.5 1.2M14 8s-1.1 2.1-3.4 3.5M3 3l10 10" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>,
  warn: (p) => <svg {...p} viewBox="0 0 16 16" fill="none"><path d="M8 2 14 13H2L8 2Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"/><path d="M8 6.5v3.5M8 11.5v.6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/></svg>,
  info: (p) => <svg {...p} viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.4"/><path d="M8 7v4M8 5v.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/></svg>,
  x: (p) => <svg {...p} viewBox="0 0 16 16" fill="none"><path d="m4.5 4.5 7 7M11.5 4.5l-7 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>,
  plus: (p) => <svg {...p} viewBox="0 0 16 16" fill="none"><path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>,
  arr: (p) => <svg {...p} viewBox="0 0 16 16" fill="none"><path d="M3.5 8h9M9 4.5l3.5 3.5-3.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  refresh: (p) => <svg {...p} viewBox="0 0 16 16" fill="none"><path d="M3 8a5 5 0 0 1 8.5-3.5L13 6M13 3v3h-3M13 8a5 5 0 0 1-8.5 3.5L3 10M3 13v-3h3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/></svg>,
  clock: (p) => <svg {...p} viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.4"/><path d="M8 4.5V8l2.2 1.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/></svg>,
  shield: (p) => <svg {...p} viewBox="0 0 16 16" fill="none"><path d="M8 1.6 13.5 4v4.5c0 3.2-2.4 5.7-5.5 6.4-3.1-.7-5.5-3.2-5.5-6.4V4L8 1.6Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"/><path d="m5.6 8 1.7 1.7L10.7 6.3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/></svg>,
  build: (p) => <svg {...p} viewBox="0 0 16 16" fill="none"><path d="M3 13V5l5-2 5 2v8" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"/><path d="M3 13h10M6 13V8.5h4V13" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/></svg>,
  layers: (p) => <svg {...p} viewBox="0 0 16 16" fill="none"><path d="M8 2 2 5l6 3 6-3-6-3ZM2 11l6 3 6-3M2 8l6 3 6-3" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" strokeLinecap="round"/></svg>,
  monitor: (p) => <svg {...p} viewBox="0 0 16 16" fill="none"><rect x="2" y="3" width="12" height="8.5" rx="1.4" stroke="currentColor" strokeWidth="1.3"/><path d="M5.5 14h5M8 11.5V14" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>,
  phone: (p) => <svg {...p} viewBox="0 0 16 16" fill="none"><rect x="4.5" y="2" width="7" height="12" rx="1.6" stroke="currentColor" strokeWidth="1.3"/><path d="M7 12h2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>,
};

/* =========================================================================
   STATE TREE — flow → state
   ========================================================================= */
const FLOWS = [
  { id: "login", label: "Login", states: [
    { id: "email",            label: "Email entry"        },
    { id: "email-invalid",    label: "Invalid email"      },
    { id: "email-loading",    label: "Email · checking"   },
    { id: "method",           label: "Method selection"   },
    { id: "method-unknown",   label: "Method · unknown email" },
    { id: "method-loading",   label: "Method · loading"   },
    { id: "password",         label: "Password"           },
    { id: "password-wrong",   label: "Password · wrong"   },
    { id: "password-locked",  label: "Password · rate-limited" },
    { id: "password-loading", label: "Password · signing in" },
  ]},
  { id: "magic", label: "Magic link", states: [
    { id: "sent",             label: "Sent"               },
    { id: "cooldown",         label: "Sent · cooldown"    },
    { id: "verifying",        label: "Verifying"          },
    { id: "verified",         label: "Verified · redirecting" },
    { id: "expired",          label: "Expired"            },
    { id: "invalid",          label: "Invalid"            },
  ]},
  { id: "reset", label: "Password reset", states: [
    { id: "request",          label: "Request"            },
    { id: "request-sent",     label: "Sent (neutral)"     },
    { id: "set-new",          label: "Set new password"   },
    { id: "mismatch",         label: "Set · mismatch"     },
    { id: "expired",          label: "Token expired"      },
    { id: "success",          label: "Success"            },
  ]},
  { id: "signup", label: "Signup", states: [
    { id: "create",           label: "Create account"     },
    { id: "create-errors",    label: "Create · errors"    },
    { id: "create-loading",   label: "Create · loading"   },
    { id: "post-branch",      label: "Post · create or join" },
    { id: "post-from-invite", label: "Post · from invite" },
  ]},
  { id: "org", label: "Organization", states: [
    { id: "picker",           label: "Picker · multiple"  },
    { id: "picker-search",    label: "Picker · search"    },
    { id: "single-redirect",  label: "Single · redirect"  },
    { id: "none",             label: "No organizations"   },
    { id: "revoked",          label: "Access revoked"     },
    { id: "create",           label: "Create · default"   },
    { id: "create-taken",     label: "Create · slug taken" },
    { id: "create-loading",   label: "Create · provisioning" },
    { id: "create-success",   label: "Create · success"   },
  ]},
  { id: "invite", label: "Invite", states: [
    { id: "accept",           label: "Accept (signed in)" },
    { id: "signed-out",       label: "Sign in to accept"  },
    { id: "wrong-email",      label: "Wrong account"      },
    { id: "expired",          label: "Expired"            },
    { id: "revoked",          label: "Revoked"            },
    { id: "already-accepted", label: "Already accepted"   },
    { id: "loading",          label: "Accepting"          },
    { id: "success",          label: "Success"            },
  ]},
  { id: "error", label: "Errors", states: [
    { id: "session",          label: "Session expired"    },
    { id: "unauthorized",     label: "Unauthorized"       },
    { id: "rate",             label: "Too many attempts"  },
    { id: "down",             label: "Service unavailable" },
    { id: "generic",          label: "Generic error"      },
  ]},
];

const FLAT = FLOWS.flatMap(f => f.states.map(s => ({ flow: f.id, state: s.id, label: s.label, flowLabel: f.label })));
const findFlow = (id) => FLOWS.find(f => f.id === id);

/* =========================================================================
   PRIMITIVES — shadcn-flavoured atoms
   ========================================================================= */
function Input({ icon, suffix, invalid, focus, className = "", inputRef, ...rest }) {
  const cls = [
    "att-input",
    icon ? "with-icon" : "",
    suffix ? "with-suffix" : "",
    invalid ? "invalid" : "",
    focus ? "focus" : "",
    className,
  ].filter(Boolean).join(" ");
  return (
    <div className="att-iw">
      {icon && <span className="att-pre">{icon}</span>}
      <input ref={inputRef} className={cls} {...rest} />
      {suffix && <span className="att-suf">{suffix}</span>}
    </div>
  );
}

function Button({ variant = "default", size = "md", full, loading, disabled, children, className = "", ...rest }) {
  const cls = [
    "att-btn",
    variant !== "default" ? `v-${variant}` : "",
    size !== "md" ? `s-${size}` : "",
    full ? "full" : "",
    (disabled || loading) ? "disabled" : "",
    className,
  ].filter(Boolean).join(" ");
  return (
    <button className={cls} disabled={disabled || loading} {...rest}>
      {loading && <span className="spin" />}
      {children}
    </button>
  );
}

function Alert({ tone = "info", icon, children }) {
  return (
    <div className={`att-alert t-${tone}`}>
      <span className="ai">{icon || (tone === "err" ? <I.warn width="14" height="14" /> : tone === "warn" ? <I.warn width="14" height="14" /> : tone === "ok" ? <I.check width="14" height="14" /> : <I.info width="14" height="14" />)}</span>
      <div className="body">{children}</div>
    </div>
  );
}

function Field({ label, hint, error, optional, right, children }) {
  return (
    <div className="att-field">
      {label && <label>{label}{optional && <span className="opt"> (optional)</span>}{right && <span className="right">{right}</span>}</label>}
      {children}
      {error && <span className="att-help err">{error}</span>}
      {!error && hint && <span className="att-help">{hint}</span>}
    </div>
  );
}

function Avatar({ initials, gradient = "a1", size = 36 }) {
  return <div className={`att-av ${gradient}`} style={{ width: size, height: size, flex: `0 0 ${size}px`, fontSize: size * 0.36 }}>{initials}</div>;
}

function Badge({ children, tone = "neutral" }) {
  return <span className={`att-badge t-${tone}`}>{children}</span>;
}

function LockedEmail({ email, initials = "AC", onChange, hideChange }) {
  return (
    <div className="att-lock">
      <Avatar initials={initials} size={26} gradient="ind" />
      <div className="em">{email}</div>
      {!hideChange && <button className="change" onClick={onChange}>Change</button>}
    </div>
  );
}

function Method({ icon, title, sub, badge, recommended, onClick, dim, asChild }) {
  return (
    <button className={`att-method ${recommended ? "rec" : ""} ${dim ? "dim" : ""}`} onClick={onClick} disabled={dim}>
      <span className="ic">{icon}</span>
      <span className="nm">{title}{sub && <span className="sub">{sub}</span>}</span>
      {badge ? <span className={`pill ${badge.tone || ""}`}>{badge.text}</span> : <I.chev className="chev" width="14" height="14" />}
    </button>
  );
}

function Steps({ active = 0, done = [], items }) {
  return (
    <div className="att-steps">
      {items.map((it, i) => (
        <Fragment key={i}>
          <div className={`step ${active === i ? "on" : ""} ${done.includes(i) ? "done" : ""}`}>
            <span className="dot">{done.includes(i) ? <I.check width="10" height="10" /> : i + 1}</span>
            <span className="nm">{it}</span>
          </div>
          {i < items.length - 1 && <span className="bar" />}
        </Fragment>
      ))}
    </div>
  );
}

function PasswordMeter({ score = 3 }) {
  return (
    <div className="att-meter">
      {[0,1,2,3].map(i => <span key={i} style={{ background: i < score ? "var(--ok)" : "var(--surface-3)" }} />)}
    </div>
  );
}

function Burst({ tone = "default", icon }) {
  return <div className={`att-burst t-${tone}`}>{icon}</div>;
}

function Spinner({ size = 14, light }) {
  return <span className={`spin ${light ? "light" : ""}`} style={{ width: size, height: size, borderWidth: Math.max(1.6, size / 9) }} />;
}

/* =========================================================================
   AUTH SHELL — full-page chrome (top bar, footer, optional aside)
   ========================================================================= */
function AuthShell({ topRight, withAside, viewport, children }) {
  if (viewport === "mobile") {
    return (
      <div className="att-mob">
        <div className="sb"><span>9:41</span><span className="right">●●● 􀙇 ▮▮</span></div>
        <div className="top">
          <span style={{ flex: 1 }} />
          {topRight && <span className="ghost">{topRight}</span>}
        </div>
        <div className="m-body">{children}</div>
        <div className="home-bar" />
      </div>
    );
  }
  return (
    <div className={`att-page ${withAside ? "with-aside" : ""}`}>
      <header className="att-top">
        <div className="brand">
          <div className="mk">A</div>
          <div className="nm">Attendoor</div>
        </div>
        <div className="grow" />
        <span className="ghost">Back to website</span>
        <span className="ghost">{topRight || "Need help?"}</span>
      </header>
      <main className="att-stage">
        <div className="stage-inner">{children}</div>
        {withAside && <Aside />}
      </main>
      <footer className="att-foot">
        <span>© 2026 Attendoor B.V.</span>
        <span className="grow" />
        <a>Privacy</a><a>Terms</a><a>Security</a><a>Status</a>
      </footer>
    </div>
  );
}

function Aside() {
  return (
    <aside className="att-aside">
      <div className="a-head"><div className="mk">A</div>Attendoor</div>
      <div className="pull">
        <h4>One sign-in for every workspace, every door, every event.</h4>
        <p>Run check-ins, track attendance, and ship event reports across all of your organizations — securely.</p>
      </div>
      <div className="ts">
        <div className="stat"><div className="k">SOC 2</div><div className="v">Type II compliant</div></div>
        <div className="stat"><div className="k">99.99%</div><div className="v">Door uptime</div></div>
        <div className="stat"><div className="k">3.4M</div><div className="v">Check-ins / yr</div></div>
      </div>
    </aside>
  );
}

/* =========================================================================
   AUTH CARD — central reusable container
   ========================================================================= */
function AuthCard({ size = "md", crest = true, children }) {
  return (
    <div className={`att-card s-${size}`}>
      {crest && <div className="crest">A</div>}
      {children}
    </div>
  );
}

/* =========================================================================
   STEP COMPONENTS — one per visible state
   ========================================================================= */
const EMAIL = "alex@company.com";
const ORG = "Acme Events";

function EmailStep({ variant = "default", onContinue }) {
  const [v, setV] = useState(variant === "default" ? "" : EMAIL);
  const invalid = variant === "invalid";
  const loading = variant === "loading";
  return (
    <AuthCard>
      <h3>Sign in</h3>
      <p className="lede">Enter your email to continue. We'll show your sign-in options next.</p>
      <Field
        label="Work email"
        error={invalid ? "Enter a valid email address — e.g. name@company.com." : null}
      >
        <Input
          type="email"
          icon={<I.mail width="15" height="15" />}
          placeholder="alex@company.com"
          value={loading ? EMAIL : (invalid ? "alex@company" : v)}
          onChange={(e) => setV(e.target.value)}
          invalid={invalid}
          focus={!invalid && !loading}
          disabled={loading}
          autoFocus={!loading}
        />
      </Field>
      <Button variant="primary" full size="lg" loading={loading} disabled={invalid} onClick={onContinue}>
        {loading ? "Checking your account…" : <>Continue <I.arr width="14" height="14" /></>}
      </Button>
      <div className="att-card-foot row">
        <span>New here? <a>Create account</a></span>
        <a>Need help?</a>
      </div>
    </AuthCard>
  );
}

function MethodStep({ variant = "default", onPick }) {
  const unknown = variant === "unknown";
  const loading = variant === "loading";
  return (
    <AuthCard size="wide" crest={false}>
      <h3>{unknown ? "Continue with email" : "Choose how to sign in"}</h3>
      <p className="lede tight">
        {unknown
          ? <>We'll send a sign-in link to <strong>{EMAIL}</strong>. If an account exists, you'll be signed in.</>
          : "Continue as the user below — or use another email."}
      </p>
      <LockedEmail email={EMAIL} />
      <div className="att-method-list" style={{ marginTop: 22 }}>
        <Method
          icon={<I.lock width="15" height="15" />}
          title="Continue with password"
          sub={unknown ? "If you've set one before" : "Last used 2 days ago"}
          recommended={!unknown}
          badge={!unknown ? { text: "Recommended" } : null}
          onClick={() => onPick && onPick("password")}
          dim={loading}
        />
        <Method
          icon={<I.spark width="15" height="15" />}
          title="Email me a sign-in link"
          sub="Tap once from your inbox — no password"
          recommended={unknown}
          badge={unknown ? { text: "Suggested" } : null}
          onClick={() => onPick && onPick("magic")}
          dim={loading}
        />
        <Method
          icon={<span style={{ display: "grid", placeItems: "center", background: "#fff", border: "1px solid var(--border-2)", borderRadius: 6, width: 24, height: 24 }}><I.google width="15" height="15" /></span>}
          title="Continue with Google"
          sub="Use your Google account"
          dim={loading}
        />
      </div>
      {loading && (
        <div style={{ marginTop: 18, display: "flex", alignItems: "center", gap: 10, color: "var(--text-2)", fontSize: 13 }}>
          <Spinner /><span>Opening Google sign-in…</span>
        </div>
      )}
      <div className="att-card-foot">
        <a>Use another email</a> · <a>Trouble signing in?</a>
      </div>
    </AuthCard>
  );
}

function PasswordStep({ variant = "default" }) {
  const [show, setShow] = useState(false);
  const wrong = variant === "wrong";
  const locked = variant === "locked";
  const loading = variant === "loading";

  if (locked) {
    return (
      <AuthCard>
        <Burst tone="warn" icon={<I.clock width="30" height="30" />} />
        <h3>Too many attempts</h3>
        <p className="lede">For your account's safety we've paused sign-in for a few minutes.</p>
        <Alert tone="warn" icon={<I.clock width="14" height="14" />}>
          Try again in <b>4 min 12 sec</b>, or sign in with a magic link or Google instead.
        </Alert>
        <Button full size="lg">Email me a sign-in link</Button>
        <Button full style={{ marginTop: 8 }}><I.google width="15" height="15" />Continue with Google</Button>
        <div className="sec-row"><a>Forgot password?</a><span className="sep">·</span><a>Contact support</a></div>
      </AuthCard>
    );
  }

  return (
    <AuthCard>
      <h3>Enter your password</h3>
      <p className="lede tight">Continue as the user below.</p>
      <LockedEmail email={EMAIL} />
      {wrong && (
        <div style={{ marginTop: 16 }}>
          <Alert tone="err">
            <b>That email and password don't match.</b> Try again or <a style={{ color: "inherit", textDecoration: "underline" }}>reset your password</a>.
          </Alert>
        </div>
      )}
      <div style={{ marginTop: 16 }}>
        <Field
          label="Password"
          right={<a>Forgot password?</a>}
          hint={wrong ? "2 attempts remaining before your account is temporarily locked." : null}
        >
          <Input
            type={show ? "text" : "password"}
            icon={<I.lock width="15" height="15" />}
            placeholder="Your password"
            defaultValue={(wrong || loading) ? "••••••••••" : ""}
            invalid={wrong}
            disabled={loading}
            suffix={<button onClick={() => setShow(!show)} aria-label={show ? "Hide" : "Show"} style={{ background: "none", border: 0, color: "inherit", cursor: "pointer", padding: 5, borderRadius: 4 }}>{show ? <I.eyeoff width="15" height="15" /> : <I.eye width="15" height="15" />}</button>}
          />
        </Field>
      </div>
      <Button variant="primary" full size="lg" loading={loading}>
        {loading ? "Signing you in…" : "Sign in"}
      </Button>
      <div className="sec-row"><a>Use a magic link instead</a><span className="sep">·</span><a>Sign in another way</a></div>
    </AuthCard>
  );
}

function MagicStep({ variant = "sent" }) {
  const [secs, setSecs] = useState(38);
  useEffect(() => {
    if (variant !== "sent" && variant !== "cooldown") return;
    const id = setInterval(() => setSecs(s => s > 0 ? s - 1 : 0), 1000);
    return () => clearInterval(id);
  }, [variant]);

  if (variant === "verifying") {
    return (
      <AuthCard crest={false}>
        <Burst tone="muted" icon={<Spinner size={26} />} />
        <h3>Signing you in…</h3>
        <p className="lede">We're verifying your sign-in link. This should take just a moment.</p>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div className="check-row done"><I.check width="14" height="14" /><span>Link verified</span></div>
          <div className="check-row"><Spinner /><span>Loading your workspaces…</span></div>
        </div>
      </AuthCard>
    );
  }

  if (variant === "verified") {
    return (
      <AuthCard crest={false}>
        <Burst tone="ok" icon={<I.check width="30" height="30" />} />
        <h3>You're signed in</h3>
        <p className="lede">Redirecting you to <strong>{ORG}</strong>…</p>
        <Button variant="primary" full size="lg">Continue<I.arr width="14" height="14" /></Button>
      </AuthCard>
    );
  }

  if (variant === "expired") {
    return (
      <AuthCard crest={false}>
        <Burst tone="err" icon={<I.clock width="30" height="30" />} />
        <h3>This sign-in link has expired</h3>
        <p className="lede">For your security, links are valid for 10 minutes and can only be used once. Send a fresh link to keep going.</p>
        <Button variant="primary" full size="lg">Send a new link</Button>
        <Button full style={{ marginTop: 8 }}>Sign in another way</Button>
        <div className="att-card-foot"><a>Change email</a></div>
      </AuthCard>
    );
  }

  if (variant === "invalid") {
    return (
      <AuthCard crest={false}>
        <Burst tone="err" icon={<I.warn width="30" height="30" />} />
        <h3>This sign-in link isn't valid</h3>
        <p className="lede">It may have already been used, or the URL was modified. Request a fresh link to continue.</p>
        <Button variant="primary" full size="lg">Send a new link</Button>
      </AuthCard>
    );
  }

  // sent / cooldown
  const cooled = variant === "cooldown";
  return (
    <AuthCard crest={false}>
      <Burst tone="default" icon={<I.spark width="30" height="30" />} />
      <h3>Check your inbox</h3>
      <p className="lede">We sent a one-time sign-in link to <strong>{EMAIL}</strong>. The link expires in <strong>10 minutes</strong> — keep this tab open.</p>
      <Button full size="lg">Open mail app<I.arr width="14" height="14" /></Button>
      <div className="att-resend">
        <I.clock width="14" height="14" style={{ color: "var(--text-3)" }} />
        <div className="pg"><div className="fill" style={{ width: cooled ? "65%" : `${(38 - secs) / 38 * 100}%` }} /></div>
        {cooled || secs > 0
          ? <span>Resend in <span className="secs">0:{String(secs).padStart(2, "0")}</span></span>
          : <a>Resend link</a>}
      </div>
      <div className="att-card-foot row"><a>Use another method</a><a>Change email</a></div>
    </AuthCard>
  );
}

function ResetStep({ variant = "request" }) {
  if (variant === "request") {
    return (
      <AuthCard>
        <h3>Reset your password</h3>
        <p className="lede">Enter the email tied to your account. We'll send instructions to reset your password.</p>
        <Field label="Email">
          <Input type="email" icon={<I.mail width="15" height="15" />} placeholder="alex@company.com" />
        </Field>
        <Button variant="primary" full size="lg">Send reset link</Button>
        <div className="att-card-foot"><a><I.chevl width="13" height="13" style={{ verticalAlign: -2 }}/> Back to sign in</a></div>
      </AuthCard>
    );
  }
  if (variant === "request-sent") {
    return (
      <AuthCard crest={false}>
        <Burst tone="default" icon={<I.mail width="30" height="30" />} />
        <h3>Check your email</h3>
        <p className="lede">If an account exists for <strong>{EMAIL}</strong>, you'll receive password reset instructions within a few minutes.</p>
        <Button full size="lg">Open Mail</Button>
        <div className="att-resend">
          <I.clock width="14" height="14" />
          <div className="pg"><div className="fill" style={{ width: "80%" }} /></div>
          <span>Resend in <span className="secs">0:12</span></span>
        </div>
        <div className="att-card-foot"><a><I.chevl width="13" height="13" style={{ verticalAlign: -2 }} /> Back to sign in</a></div>
      </AuthCard>
    );
  }
  if (variant === "set-new" || variant === "mismatch") {
    const mismatch = variant === "mismatch";
    return (
      <AuthCard>
        <h3>Choose a new password</h3>
        <p className="lede tight">For <strong>{EMAIL}</strong></p>
        <LockedEmail email={EMAIL} hideChange />
        <div style={{ marginTop: 16 }}>
          <Field label="New password">
            <Input type="text" icon={<I.lock width="15" height="15" />} defaultValue="brightline-2026!" focus />
            <PasswordMeter score={3} />
          </Field>
        </div>
        <Field
          label="Confirm password"
          hint={mismatch ? null : "Passwords match."}
          error={mismatch ? "Passwords don't match." : null}
        >
          <Input
            type="password"
            icon={<I.lock width="15" height="15" />}
            defaultValue={mismatch ? "••••••••" : "••••••••••••••••"}
            invalid={mismatch}
          />
        </Field>
        <Button variant="primary" full size="lg" disabled={mismatch}>Update password &amp; sign in</Button>
      </AuthCard>
    );
  }
  if (variant === "expired") {
    return (
      <AuthCard crest={false}>
        <Burst tone="err" icon={<I.clock width="30" height="30" />} />
        <h3>This reset link has expired</h3>
        <p className="lede">For your security, password reset links are valid for 30 minutes. Request a fresh link to keep going.</p>
        <Button variant="primary" full size="lg">Request a new reset link</Button>
        <Button full style={{ marginTop: 8 }}>Back to sign in</Button>
      </AuthCard>
    );
  }
  // success
  return (
    <AuthCard crest={false}>
      <Burst tone="ok" icon={<I.check width="30" height="30" />} />
      <h3>Password updated</h3>
      <p className="lede">You've been signed in to Attendoor on this device. Other sessions have been signed out for your security.</p>
      <Button variant="primary" full size="lg">Continue<I.arr width="14" height="14" /></Button>
      <div className="att-card-foot"><a>Review active sessions</a></div>
    </AuthCard>
  );
}

function SignupStep({ variant = "create" }) {
  const errors = variant === "create-errors";
  const loading = variant === "create-loading";

  if (variant === "post-branch" || variant === "post-from-invite") {
    const fromInvite = variant === "post-from-invite";
    return (
      <AuthCard size="wide" crest={false}>
        <Steps items={["Account", "Workspace"]} done={[0]} active={1} />
        <h3>Set up your workspace</h3>
        <p className="lede">Welcome, Alex. {fromInvite ? "Continue to the workspace you were invited to, or set up your own." : "To finish setup, create a new organization or join an existing one with an invite."}</p>
        {fromInvite && (
          <div className="att-invite-hd" style={{ marginBottom: 16 }}>
            <Avatar initials="NS" gradient="a2" size={42} />
            <div style={{ flex: 1 }}>
              <div className="nm">Northstar Studio</div>
              <div className="sub">Invited by Emma Johnson</div>
            </div>
            <span className="role">Admin</span>
          </div>
        )}
        <div className="att-method-list">
          {fromInvite && (
            <Method
              icon={<I.arr width="15" height="15" />}
              title="Continue to Northstar Studio"
              sub="Accept the invite Emma sent you"
              recommended
              badge={{ text: "Suggested" }}
            />
          )}
          <Method
            icon={<I.build width="15" height="15" />}
            title="Create a new organization"
            sub="Set up a fresh workspace for your team"
            recommended={!fromInvite}
            badge={!fromInvite ? { text: "Recommended" } : null}
          />
          {!fromInvite && (
            <Method
              icon={<I.mail width="15" height="15" />}
              title="Join with an invite link"
              sub="Paste a link your teammate sent you"
            />
          )}
        </div>
        <div style={{ marginTop: 18 }}>
          <Alert tone="info">Waiting on an invite? You can come back any time — we'll keep your account ready.</Alert>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard size="wide" crest={false}>
      <Steps items={["Account", "Workspace"]} active={0} />
      <h3>Create your account</h3>
      <p className="lede">It only takes a minute. You'll set up a workspace next.</p>
      <Field label="Full name" error={errors ? "Enter your full name." : null}>
        <Input placeholder="Alex Carter" defaultValue={errors ? "" : "Alex Carter"} invalid={errors} />
      </Field>
      <Field label="Work email">
        <Input
          type="email"
          icon={<I.mail width="15" height="15" />}
          defaultValue={EMAIL}
          suffix={<span style={{ color: "var(--ok)" }}><I.check width="15" height="15" /></span>}
        />
      </Field>
      <Field
        label="Password"
        error={errors ? "Use at least 12 characters with a number." : null}
      >
        <Input
          type="text"
          icon={<I.lock width="15" height="15" />}
          defaultValue={errors ? "alex2026" : "brightline-2026!"}
          invalid={errors}
          focus={!errors}
        />
        <PasswordMeter score={errors ? 1 : 3} />
        {!errors && <span className="att-help ok">Strong — 12+ characters with a number and symbol.</span>}
      </Field>
      <label className={`att-check ${errors ? "" : "on"}`}>
        <span className="box">{!errors && <I.check width="11" height="11" />}</span>
        <span>I agree to Attendoor's <a>Terms</a> and <a>Privacy Policy</a>.</span>
      </label>
      <Button variant="primary" full size="lg" loading={loading} disabled={errors}>
        {loading ? "Creating your account…" : <>Create account<I.arr width="14" height="14" /></>}
      </Button>
      <div className="att-or">or sign up with</div>
      <Button full><I.google width="17" height="17" />Continue with Google</Button>
    </AuthCard>
  );
}

const ORGS = [
  { id: "acme", name: "Acme Events", role: "Owner", members: 12, host: "acme.attendoor.app", last: "2 min ago", grad: "a1", initials: "AE" },
  { id: "ns",   name: "Northstar Studio", role: "Admin", members: 48, host: "northstar.attendoor.app", last: "yesterday", grad: "a2", initials: "NS" },
  { id: "bo",   name: "Brightline Operations", role: "Member", members: 22, host: "brightline.attendoor.app", last: "3 days ago", grad: "a3", initials: "BO" },
  { id: "pd",   name: "Piazza Dinner Co.", role: "Member", members: 6, host: "piazza.attendoor.app", last: "2 weeks ago", grad: "a4", initials: "PD" },
];

function OrgStep({ variant = "picker" }) {
  const [selected, setSelected] = useState("acme");
  const [query, setQuery] = useState(variant === "picker-search" ? "north" : "");
  const filtered = useMemo(() => ORGS.filter(o => o.name.toLowerCase().includes(query.toLowerCase())), [query]);
  const sel = ORGS.find(o => o.id === selected) || ORGS[0];

  if (variant === "single-redirect") {
    return (
      <AuthCard crest={false}>
        <div className="att-org" style={{ padding: "0 0 16px", cursor: "default", borderBottom: "1px solid var(--border-1)", marginBottom: 18 }}>
          <Avatar initials="AE" gradient="a1" />
          <div className="body">
            <div className="nm">Acme Events</div>
            <div className="meta"><Badge>Owner</Badge><span>· your only workspace</span></div>
          </div>
        </div>
        <h3 style={{ fontSize: 18 }}>Continuing to Acme Events…</h3>
        <p className="lede">You'll be redirected automatically.</p>
        <div style={{ display: "flex", alignItems: "center", gap: 11, padding: "12px 14px", background: "var(--surface-3)", borderRadius: 9, fontSize: 13, color: "var(--text-2)" }}>
          <Spinner /> Loading workspace data…
        </div>
        <div className="sec-row"><a>Take me to the picker instead</a><span className="sep">·</span><a>Sign out</a></div>
      </AuthCard>
    );
  }

  if (variant === "none") {
    return (
      <AuthCard size="wide" crest={false}>
        <Burst tone="muted" icon={<I.layers width="30" height="30" />} />
        <h3>You're not part of any workspace yet</h3>
        <p className="lede">Create a new organization to get started, or join an existing one with an invite link from a teammate.</p>
        <Button variant="primary" full size="lg"><I.plus width="14" height="14" />Create a new organization</Button>
        <Button full style={{ marginTop: 8 }}>I have an invite link</Button>
        <div className="att-card-foot"><a>Sign out</a></div>
      </AuthCard>
    );
  }

  if (variant === "revoked") {
    return (
      <AuthCard size="wide" crest={false}>
        <Alert tone="warn">
          <b>Your access to Acme Events was revoked.</b> Continue with one of your other workspaces, or request access again.
        </Alert>
        <h3 style={{ marginTop: 8 }}>Choose a workspace</h3>
        <p className="lede">You can still continue with the workspaces below.</p>
        <div className="att-org-list">
          <div className="att-org disabled">
            <Avatar initials="AE" gradient="a1" />
            <div className="body">
              <div className="nm">Acme Events</div>
              <div className="meta"><Badge tone="err">Access revoked</Badge><span className="sep">·</span><span>by Emma Johnson</span></div>
            </div>
            <a style={{ fontSize: 12, color: "var(--accent-fg)" }}>Request access</a>
          </div>
          <div className="att-org sel" onClick={() => {}}>
            <Avatar initials="NS" gradient="a2" />
            <div className="body">
              <div className="nm">Northstar Studio</div>
              <div className="meta"><Badge>Admin</Badge><span>48 members</span></div>
            </div>
            <I.check className="ck" width="18" height="18" />
          </div>
          <div className="att-org">
            <Avatar initials="BO" gradient="a3" />
            <div className="body">
              <div className="nm">Brightline Operations</div>
              <div className="meta"><Badge tone="muted">Member</Badge></div>
            </div>
          </div>
        </div>
        <Button variant="primary" full size="lg" style={{ marginTop: 18 }}>Continue to Northstar Studio<I.arr width="14" height="14" /></Button>
      </AuthCard>
    );
  }

  if (variant === "create" || variant === "create-taken" || variant === "create-loading" || variant === "create-success") {
    if (variant === "create-loading") {
      return (
        <AuthCard size="wide" crest={false}>
          <Burst tone="muted" icon={<I.build width="30" height="30" />} />
          <h3>Spinning up Brightline Operations…</h3>
          <p className="lede">Setting up your workspace, default roles and starter event. This usually takes 5 to 10 seconds.</p>
          <div style={{ display: "flex", flexDirection: "column", gap: 13, marginTop: 6 }}>
            <div className="check-row done"><I.check width="14" height="14" /><span>Workspace created</span></div>
            <div className="check-row done"><I.check width="14" height="14" /><span>Default roles configured</span></div>
            <div className="check-row"><Spinner /><span>Creating your first event…</span></div>
            <div className="check-row pending"><span className="dot" /><span>Sending welcome email</span></div>
          </div>
        </AuthCard>
      );
    }
    if (variant === "create-success") {
      return (
        <AuthCard crest={false}>
          <Burst tone="ok" icon={<I.check width="30" height="30" />} />
          <h3>Workspace ready</h3>
          <p className="lede">Brightline Operations is set up. We've created a sample event for you to explore.</p>
          <Button variant="primary" full size="lg">Open workspace<I.arr width="14" height="14" /></Button>
          <div className="att-card-foot"><a>Invite teammates first</a></div>
        </AuthCard>
      );
    }
    const taken = variant === "create-taken";
    return (
      <AuthCard size="wide" crest={false}>
        <Steps items={["Account", "Workspace"]} done={[0]} active={1} />
        <h3>Create your workspace</h3>
        <p className="lede">A workspace is a shared space for your team's events, attendees and reports. You can rename it later.</p>
        <Field label="Organization name">
          <Input defaultValue={taken ? "Acme" : "Brightline Operations"} focus={!taken} />
        </Field>
        <Field
          label="Workspace URL"
          optional
          hint={taken ? null : "Available · used in invite and share links."}
          error={taken ? <>Already taken. Try <a style={{ color: "inherit", textDecoration: "underline" }}>acme-events</a> or <a style={{ color: "inherit", textDecoration: "underline" }}>acme26</a>.</> : null}
        >
          <div className={`att-slug ${taken ? "bad" : ""}`}>
            <span className="pf">attendoor.app/</span>
            <input defaultValue={taken ? "acme" : "brightline-ops"} />
            <span className="ci" style={{ color: taken ? "var(--err)" : "var(--ok)" }}>
              {taken ? <I.x width="14" height="14" /> : <I.check width="14" height="14" />}
            </span>
          </div>
        </Field>
        {!taken && (
          <div className="att-notes">
            <b>What happens next</b>
            <ul>
              <li>You'll be the workspace owner.</li>
              <li>We'll create an example event for you to explore.</li>
              <li>You can invite teammates from Settings → Members.</li>
            </ul>
          </div>
        )}
        <Button variant="primary" full size="lg" disabled={taken} style={{ marginTop: 16 }}>
          <I.build width="14" height="14" />Create workspace
        </Button>
      </AuthCard>
    );
  }

  // picker / picker-search
  const showSearch = variant === "picker-search";
  return (
    <AuthCard size="xwide" crest={false}>
      <h3>Choose an organization</h3>
      <p className="lede">{showSearch ? "19 organizations · filter by name or workspace URL." : "Select the workspace you want to continue to."}</p>
      {showSearch && (
        <div style={{ position: "relative", marginBottom: 12 }}>
          <span style={{ position: "absolute", left: 13, top: "50%", transform: "translateY(-50%)", color: "var(--text-3)" }}><I.search width="14" height="14" /></span>
          <Input placeholder="Search organizations" value={query} onChange={(e) => setQuery(e.target.value)} icon={<span style={{ visibility: "hidden" }}><I.search width="14" height="14"/></span>} />
        </div>
      )}
      <div className="att-org-list">
        {filtered.map(o => (
          <button key={o.id} className={`att-org ${selected === o.id ? "sel" : ""}`} onClick={() => setSelected(o.id)}>
            <Avatar initials={o.initials} gradient={o.grad} />
            <div className="body">
              <div className="nm">{o.name} <span className="last">· {o.last}</span></div>
              <div className="meta"><Badge tone={o.role === "Member" ? "muted" : "neutral"}>{o.role}</Badge><span>{o.members} members</span><span className="sep">·</span><span>{o.host}</span></div>
            </div>
            <I.check className="ck" width="18" height="18" />
          </button>
        ))}
        {filtered.length === 0 && (
          <div style={{ padding: "20px", textAlign: "center", color: "var(--text-3)", fontSize: 13 }}>
            No workspaces match "{query}".
          </div>
        )}
      </div>
      <Button variant="primary" full size="lg" style={{ marginTop: 18 }} disabled={!sel}>
        Continue to {sel.name}<I.arr width="14" height="14" />
      </Button>
      <div className="att-card-foot row">
        <a><I.plus width="13" height="13" style={{ verticalAlign: -2 }}/> Create new organization</a>
        <a>Use an invite link</a>
      </div>
    </AuthCard>
  );
}

function InviteStep({ variant = "accept" }) {
  if (variant === "loading") {
    return (
      <AuthCard size="wide" crest={false}>
        <Burst tone="muted" icon={<Spinner size={26} />} />
        <h3>Accepting your invite…</h3>
        <p className="lede">We're adding you to <strong>Northstar Studio</strong>. This usually takes a couple of seconds.</p>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div className="check-row done"><I.check width="14" height="14" /><span>Invite verified</span></div>
          <div className="check-row done"><I.check width="14" height="14" /><span>Role assigned · Admin</span></div>
          <div className="check-row"><Spinner /><span>Joining workspace…</span></div>
        </div>
      </AuthCard>
    );
  }
  if (variant === "success") {
    return (
      <AuthCard crest={false}>
        <Burst tone="ok" icon={<I.check width="30" height="30" />} />
        <h3>Welcome to Northstar Studio</h3>
        <p className="lede">You've joined as <strong>Admin</strong>. We'll take you to the workspace now.</p>
        <Button variant="primary" full size="lg">Open Northstar Studio<I.arr width="14" height="14" /></Button>
        <div className="att-card-foot"><a>Switch organization</a></div>
      </AuthCard>
    );
  }
  if (variant === "expired" || variant === "revoked") {
    const exp = variant === "expired";
    return (
      <AuthCard size="wide" crest={false}>
        <Burst tone="err" icon={<I.warn width="30" height="30" />} />
        <h3>{exp ? "This invite has expired" : "This invite has been revoked"}</h3>
        <p className="lede">
          {exp
            ? "Invites are valid for 14 days. Ask Emma to send a fresh link."
            : "The workspace owner revoked this invite. Ask them to send a new one if you should still have access."}
        </p>
        <div className="att-invite-hd" style={{ opacity: 0.85, marginTop: 4 }}>
          <Avatar initials="NS" gradient="a2" size={42} />
          <div style={{ flex: 1 }}>
            <div className="nm" style={{ color: "var(--text-2)" }}>Northstar Studio</div>
            <div className="sub">Invited by Emma Johnson · {exp ? "17 days ago" : "5 days ago"}</div>
          </div>
          <span className="role exp">{exp ? "Expired" : "Revoked"}</span>
        </div>
        <Button variant="primary" full size="lg" style={{ marginTop: 18 }}>
          <I.mail width="14" height="14" />Request a new invite
        </Button>
        <Button full style={{ marginTop: 8 }}>Sign in to a different workspace</Button>
      </AuthCard>
    );
  }
  if (variant === "already-accepted") {
    return (
      <AuthCard size="wide" crest={false}>
        <Alert tone="info"><b>You're already a member of Northstar Studio.</b> No need to accept the invite again.</Alert>
        <h3 style={{ marginTop: 8 }}>Northstar Studio</h3>
        <p className="lede">Continue to your workspace to pick up where you left off.</p>
        <div className="att-invite-hd" style={{ marginBottom: 18 }}>
          <Avatar initials="NS" gradient="a2" size={42} />
          <div style={{ flex: 1 }}>
            <div className="nm">Northstar Studio</div>
            <div className="sub">northstar.attendoor.app · 48 members</div>
          </div>
          <span className="role">Admin</span>
        </div>
        <Button variant="primary" full size="lg">Continue to Northstar Studio<I.arr width="14" height="14" /></Button>
      </AuthCard>
    );
  }
  if (variant === "wrong-email") {
    return (
      <AuthCard size="wide" crest={false}>
        <div className="att-invite-hd" style={{ marginBottom: 18 }}>
          <Avatar initials="NS" gradient="a2" size={42} />
          <div style={{ flex: 1 }}><div className="nm">Northstar Studio</div><div className="sub">Invited by Emma Johnson</div></div>
          <span className="role">Admin</span>
        </div>
        <Alert tone="warn">
          <b>This invite was sent to a different address.</b> Sign in as <b>{EMAIL}</b> to accept it, or ask Emma to re-send it to <b>priya@brightline.io</b>.
        </Alert>
        <div style={{ marginTop: 16 }}>
          <Button variant="primary" full size="lg">Sign in with another account</Button>
          <Button full style={{ marginTop: 8 }}>Request invite for priya@brightline.io</Button>
        </div>
      </AuthCard>
    );
  }
  if (variant === "signed-out") {
    return (
      <AuthCard size="wide" crest={false}>
        <div className="att-invite-hd" style={{ marginBottom: 18 }}>
          <Avatar initials="NS" gradient="a2" size={42} />
          <div style={{ flex: 1 }}><div className="nm">Northstar Studio</div><div className="sub">Invited by Emma Johnson</div></div>
          <span className="role">Admin</span>
        </div>
        <h3>Sign in to accept your invite</h3>
        <p className="lede tight">Use the email this invite was sent to.</p>
        <Field label="Email" hint={<>This invite was sent to <b>a•••@company.com</b>.</>}>
          <Input type="email" icon={<I.mail width="15" height="15" />} defaultValue={EMAIL} />
        </Field>
        <Button variant="primary" full size="lg">Continue<I.arr width="14" height="14" /></Button>
        <div className="att-or">or</div>
        <Button full><I.google width="17" height="17" />Continue with Google</Button>
        <div className="att-card-foot">No account yet? We'll create one for you in the next step.</div>
      </AuthCard>
    );
  }
  // accept
  return (
    <AuthCard size="xwide" crest={false}>
      <div className="att-invite-hd">
        <Avatar initials="NS" gradient="a2" size={46} />
        <div style={{ flex: 1 }}>
          <div className="nm">Northstar Studio</div>
          <div className="sub">northstar.attendoor.app · 48 members</div>
        </div>
        <span className="role">Admin</span>
      </div>
      <h3>You've been invited to Northstar Studio</h3>
      <p className="lede">
        <strong>Emma Johnson</strong> invited you to join as an <strong>Admin</strong>.
        Admins can create events, manage attendees, and invite teammates.
      </p>
      <div className="att-you-are">
        <Avatar initials="AC" size={24} gradient="ind" />
        <span>Accepting as <b>{EMAIL}</b></span>
        <div style={{ flex: 1 }} />
        <a style={{ color: "inherit", textDecoration: "underline", fontWeight: 500 }}>Switch account</a>
      </div>
      <Button variant="primary" full size="lg">Accept &amp; continue<I.arr width="14" height="14" /></Button>
      <Button full style={{ marginTop: 8 }}>Decline invite</Button>
    </AuthCard>
  );
}

function ErrorStep({ variant = "session" }) {
  const map = {
    session: { tone: "warn", icon: <I.clock width="30" height="30" />, title: "Your session has timed out", body: "For your security we signed you out after a period of inactivity. Sign back in to pick up where you left off — your draft is saved.", cta: "Sign back in", showLock: true },
    unauthorized: { tone: "err", icon: <I.shield width="30" height="30" />, title: "You don't have access to this page", body: "Your account doesn't have permission to view this resource. Switch to a workspace where you have access, or contact your admin.", cta: "Switch workspace" },
    rate: { tone: "warn", icon: <I.clock width="30" height="30" />, title: "Too many attempts", body: "We've paused sign-in for a few minutes for your account's safety. Try again shortly, or use a magic link.", cta: "Email me a sign-in link" },
    down: { tone: "muted", icon: <I.warn width="30" height="30" />, title: "We're having trouble signing you in", body: "Authentication is temporarily unavailable. Try again in a moment, or check our status page for live updates.", cta: <><I.refresh width="14" height="14" />Try again</>, ref: "7c4a-AUTH-503 · 12:42 UTC" },
    generic: { tone: "err", icon: <I.warn width="30" height="30" />, title: "Something went wrong", body: "We couldn't complete your request. Please try again. If the problem persists, contact support and share the reference below.", cta: <><I.refresh width="14" height="14" />Try again</>, ref: "ce91-AUTH-500" },
  };
  const m = map[variant];
  return (
    <AuthCard crest={false}>
      <Burst tone={m.tone} icon={m.icon} />
      <h3>{m.title}</h3>
      <p className="lede">{m.body}</p>
      {m.showLock && <LockedEmail email={EMAIL} hideChange />}
      <Button variant="primary" full size="lg" style={{ marginTop: m.showLock ? 14 : 0 }}>{m.cta}</Button>
      {variant === "down" && <Button full style={{ marginTop: 8 }}>Open status page</Button>}
      {variant === "rate" && <Button full style={{ marginTop: 8 }}>Forgot password?</Button>}
      {m.ref && <div className="att-card-foot" style={{ fontFamily: "var(--font-mono)", fontSize: 11 }}>Reference: {m.ref}</div>}
    </AuthCard>
  );
}

/* =========================================================================
   PROTOTYPE SWITCHER
   ========================================================================= */
function PrototypeSwitcher({ flow, state, viewport, withAside, onChange, collapsed, onToggle }) {
  const flowDef = findFlow(flow);
  return (
    <div className={`proto-panel ${collapsed ? "collapsed" : ""}`}>
      <header className="proto-h" onClick={onToggle}>
        <span className="dot" />
        <div className="t">
          <div className="title">Prototype controls</div>
          <div className="sub">{flowDef.label} · <span style={{ color: "var(--text-1)" }}>{flowDef.states.find(s => s.id === state)?.label}</span></div>
        </div>
        <button className="ic-btn" aria-label={collapsed ? "Expand" : "Collapse"}>
          <I.chevd width="14" height="14" style={{ transform: collapsed ? "rotate(180deg)" : "none", transition: "transform .15s" }}/>
        </button>
      </header>
      {!collapsed && (
        <div className="proto-body">
          <div className="proto-section">
            <div className="proto-label">Viewport</div>
            <div className="seg">
              <button className={viewport === "desktop" ? "on" : ""} onClick={() => onChange({ viewport: "desktop" })}>
                <I.monitor width="13" height="13" />Desktop
              </button>
              <button className={viewport === "mobile" ? "on" : ""} onClick={() => onChange({ viewport: "mobile" })}>
                <I.phone width="13" height="13" />Mobile
              </button>
            </div>
          </div>
          {viewport === "desktop" && (
            <div className="proto-section">
              <div className="proto-label">Side panel</div>
              <div className="seg">
                <button className={!withAside ? "on" : ""} onClick={() => onChange({ withAside: false })}>Off</button>
                <button className={withAside ? "on" : ""} onClick={() => onChange({ withAside: true })}>On</button>
              </div>
            </div>
          )}
          <div className="proto-section">
            <div className="proto-label">Flow</div>
            <div className="proto-flow-grid">
              {FLOWS.map(f => (
                <button
                  key={f.id}
                  className={`proto-flow ${flow === f.id ? "on" : ""}`}
                  onClick={() => onChange({ flow: f.id, state: f.states[0].id })}
                >{f.label}</button>
              ))}
            </div>
          </div>
          <div className="proto-section">
            <div className="proto-label">State <span style={{ color: "var(--text-3)", fontWeight: 400 }}>· {flowDef.states.length}</span></div>
            <div className="proto-states">
              {flowDef.states.map(s => (
                <button
                  key={s.id}
                  className={`proto-state ${state === s.id ? "on" : ""}`}
                  onClick={() => onChange({ state: s.id })}
                >
                  <span className="ix">{s.id === state ? "●" : "○"}</span>
                  {s.label}
                </button>
              ))}
            </div>
          </div>
          <div className="proto-section proto-jump">
            <div className="proto-label">Jump</div>
            <div className="proto-jump-row">
              <button onClick={() => jump(-1, flow, state, onChange)}><I.chevl width="13" height="13" /></button>
              <button onClick={() => jump(1, flow, state, onChange)}><I.chev width="13" height="13" /></button>
              <span style={{ color: "var(--text-3)", fontSize: 11.5, marginLeft: 6 }}>or use ←/→</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function jump(delta, flow, state, onChange) {
  const idx = FLAT.findIndex(s => s.flow === flow && s.state === state);
  const next = FLAT[(idx + delta + FLAT.length) % FLAT.length];
  onChange({ flow: next.flow, state: next.state });
}

/* =========================================================================
   APP
   ========================================================================= */
function App() {
  const [flow, setFlow] = useState("login");
  const [state, setState] = useState("email");
  const [viewport, setViewport] = useState("desktop");
  const [withAside, setWithAside] = useState(true);
  const [collapsed, setCollapsed] = useState(false);

  const apply = (patch) => {
    if (patch.flow !== undefined) setFlow(patch.flow);
    if (patch.state !== undefined) setState(patch.state);
    if (patch.viewport !== undefined) setViewport(patch.viewport);
    if (patch.withAside !== undefined) setWithAside(patch.withAside);
  };

  // keyboard ←/→
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.matches("input, textarea")) return;
      if (e.key === "ArrowRight") jump(1, flow, state, apply);
      if (e.key === "ArrowLeft") jump(-1, flow, state, apply);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [flow, state]);

  // contextual top-right per flow
  const topRight = useMemo(() => {
    if (flow === "signup") return "Have an account? Sign in";
    if (flow === "org" && (state === "picker" || state === "picker-search" || state === "single-redirect" || state === "none" || state === "revoked")) return "Sign out";
    if (flow === "invite" && (state === "accept" || state === "wrong-email" || state === "already-accepted")) return "Signed in as " + EMAIL;
    return "Need help?";
  }, [flow, state]);

  // post-signup-from-invite uses aside automatically off; otherwise honor toggle
  const showAside = withAside && !(flow === "org" && (state === "picker" || state === "picker-search")) && !(flow === "invite" && state === "accept");

  // active step
  const Step = useMemo(() => {
    if (flow === "login") {
      if (state === "email") return <EmailStep onContinue={() => setState("method")} />;
      if (state === "email-invalid") return <EmailStep variant="invalid" />;
      if (state === "email-loading") return <EmailStep variant="loading" />;
      if (state === "method") return <MethodStep onPick={(m) => { if (m === "password") setState("password"); else if (m === "magic") { setFlow("magic"); setState("sent"); } }} />;
      if (state === "method-unknown") return <MethodStep variant="unknown" />;
      if (state === "method-loading") return <MethodStep variant="loading" />;
      if (state === "password") return <PasswordStep />;
      if (state === "password-wrong") return <PasswordStep variant="wrong" />;
      if (state === "password-locked") return <PasswordStep variant="locked" />;
      if (state === "password-loading") return <PasswordStep variant="loading" />;
    }
    if (flow === "magic") return <MagicStep variant={state} />;
    if (flow === "reset") return <ResetStep variant={state} />;
    if (flow === "signup") return <SignupStep variant={state} />;
    if (flow === "org") return <OrgStep variant={state} key={state} />;
    if (flow === "invite") return <InviteStep variant={state} />;
    if (flow === "error") return <ErrorStep variant={state} />;
    return null;
  }, [flow, state]);

  // animation key
  const key = `${flow}.${state}.${viewport}`;

  return (
    <>
      <AuthShell topRight={topRight} withAside={viewport === "desktop" && showAside} viewport={viewport}>
        <div key={key} className="att-anim">{Step}</div>
      </AuthShell>
      <PrototypeSwitcher
        flow={flow} state={state}
        viewport={viewport} withAside={withAside}
        onChange={apply}
        collapsed={collapsed}
        onToggle={() => setCollapsed(!collapsed)}
      />
    </>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
