// biome-ignore-all lint: reason
/* Runsheet — Auth MVP. Simple flow: 11 essential screens. */
const { useState, useEffect, useMemo } = React;

const I = {
  mail: (p) => (
    <svg {...p} viewBox="0 0 16 16" fill="none">
      <rect
        x="2"
        y="3.5"
        width="12"
        height="9"
        rx="1.5"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <path
        d="m2.5 4.5 5.5 4 5.5-4"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  ),
  lock: (p) => (
    <svg {...p} viewBox="0 0 16 16" fill="none">
      <rect
        x="3"
        y="7"
        width="10"
        height="7"
        rx="1.4"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <path
        d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"
        stroke="currentColor"
        strokeWidth="1.4"
      />
    </svg>
  ),
  user: (p) => (
    <svg {...p} viewBox="0 0 16 16" fill="none">
      <circle cx="8" cy="6" r="2.6" stroke="currentColor" strokeWidth="1.4" />
      <path
        d="M3 13.5c.7-2.4 2.7-3.7 5-3.7s4.3 1.3 5 3.7"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  ),
  build: (p) => (
    <svg {...p} viewBox="0 0 16 16" fill="none">
      <path
        d="M3 13V5l5-2 5 2v8"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M3 13h10M6 13V8.5h4V13"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  ),
  google: (p) => (
    <svg {...p} viewBox="0 0 18 18">
      <path
        d="M17.64 9.205c0-.639-.057-1.252-.164-1.841H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.258h2.908c1.702-1.567 2.684-3.875 2.684-6.614Z"
        fill="#4285F4"
      />
      <path
        d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18Z"
        fill="#34A853"
      />
      <path
        d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332Z"
        fill="#FBBC05"
      />
      <path
        d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58Z"
        fill="#EA4335"
      />
    </svg>
  ),
  chev: (p) => (
    <svg {...p} viewBox="0 0 16 16" fill="none">
      <path
        d="m6 4 4 4-4 4"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  ),
  chevl: (p) => (
    <svg {...p} viewBox="0 0 16 16" fill="none">
      <path
        d="m10 4-4 4 4 4"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  ),
  check: (p) => (
    <svg {...p} viewBox="0 0 16 16" fill="none">
      <path
        d="m3.5 8 3 3 6-6.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  eye: (p) => (
    <svg {...p} viewBox="0 0 16 16" fill="none">
      <path
        d="M1.5 8s2.4-4.5 6.5-4.5S14.5 8 14.5 8 12.1 12.5 8 12.5 1.5 8 1.5 8Z"
        stroke="currentColor"
        strokeWidth="1.3"
      />
      <circle cx="8" cy="8" r="1.8" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  ),
  eyeoff: (p) => (
    <svg {...p} viewBox="0 0 16 16" fill="none">
      <path
        d="M2 8s2.4-4.5 6-4.5c1.4 0 2.6.5 3.5 1.2M14 8s-1.1 2.1-3.4 3.5M3 3l10 10"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </svg>
  ),
  warn: (p) => (
    <svg {...p} viewBox="0 0 16 16" fill="none">
      <path
        d="M8 2 14 13H2L8 2Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M8 6.5v3.5M8 11.5v.6"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  ),
  arr: (p) => (
    <svg {...p} viewBox="0 0 16 16" fill="none">
      <path
        d="M3.5 8h9M9 4.5l3.5 3.5-3.5 3.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  monitor: (p) => (
    <svg {...p} viewBox="0 0 16 16" fill="none">
      <rect
        x="2"
        y="3"
        width="12"
        height="8.5"
        rx="1.4"
        stroke="currentColor"
        strokeWidth="1.3"
      />
      <path
        d="M5.5 14h5M8 11.5V14"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </svg>
  ),
  phone: (p) => (
    <svg {...p} viewBox="0 0 16 16" fill="none">
      <rect
        x="4.5"
        y="2"
        width="7"
        height="12"
        rx="1.6"
        stroke="currentColor"
        strokeWidth="1.3"
      />
      <path
        d="M7 12h2"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </svg>
  ),
};

/* ============== Primitives ============== */
function Input({ icon, suffix, invalid, focus, className = "", ...rest }) {
  const cls = [
    "input",
    icon ? "with-icon" : "",
    suffix ? "with-suffix" : "",
    invalid ? "invalid" : "",
    focus ? "focus" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <div className="iw">
      {icon && <span className="pre">{icon}</span>}
      <input className={cls} {...rest} />
      {suffix && <span className="suf">{suffix}</span>}
    </div>
  );
}
function Button({
  variant = "default",
  size = "md",
  full,
  loading,
  disabled,
  children,
  ...rest
}) {
  const cls = [
    "btn",
    variant !== "default" ? `v-${variant}` : "",
    size !== "md" ? `s-${size}` : "",
    full ? "full" : "",
    disabled || loading ? "disabled" : "",
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <button className={cls} disabled={disabled || loading} {...rest}>
      {loading && <span className="spin" />}
      {children}
    </button>
  );
}
function Field({ label, hint, error, optional, right, children }) {
  return (
    <div className="field">
      {label && (
        <label>
          {label}
          {optional && <span className="opt"> (optional)</span>}
          {right && <span className="right">{right}</span>}
        </label>
      )}
      {children}
      {error && <span className="help err">{error}</span>}
      {!error && hint && <span className="help">{hint}</span>}
    </div>
  );
}
function Avatar({ initials, gradient = "a1", size = 36 }) {
  return (
    <div
      className={`av ${gradient}`}
      style={{
        width: size,
        height: size,
        flex: `0 0 ${size}px`,
        fontSize: Math.round(size * 0.36),
      }}
    >
      {initials}
    </div>
  );
}
function Burst({ tone = "default", icon }) {
  return <div className={`burst t-${tone}`}>{icon}</div>;
}
function Alert({ tone = "info", children }) {
  const ic =
    tone === "ok" ? (
      <I.check width="14" height="14" />
    ) : (
      <I.warn width="14" height="14" />
    );
  return (
    <div className={`alert t-${tone}`}>
      <span className="ai">{ic}</span>
      <div className="body">{children}</div>
    </div>
  );
}

/* ============== Card + Shell ============== */
function Card({ size = "md", crest = true, children }) {
  return (
    <div className={`card s-${size}`}>
      {crest && <div className="crest">A</div>}
      {children}
    </div>
  );
}
function Shell({ withAside, viewport, children }) {
  if (viewport === "mobile") {
    return (
      <div className="mob">
        <div className="sb">
          <span>9:41</span>
          <span style={{ fontSize: 11, letterSpacing: ".05em" }}>●●● 􀙇 ▮▮</span>
        </div>
        <div className="m-body">
          <div className="m-logo">
            <div className="mk">A</div>
            <div className="nm">Runsheet</div>
          </div>
          {children}
          <div className="m-legal">
            <a>Privacy</a>
            <a>Terms</a>
            <a>Security</a>
          </div>
        </div>
        <div className="home-bar" />
      </div>
    );
  }
  return (
    <div className={`page ${withAside ? "with-aside" : ""}`}>
      <div className="left-area">
        <div className="float-logo">
          <div className="mk">A</div>
          <div className="nm">Runsheet</div>
        </div>
        {children}
        <div className="float-legal">
          <a>Privacy</a>
          <a>Terms</a>
          <a>Security</a>
        </div>
      </div>
      {withAside && <Aside />}
    </div>
  );
}
function Aside() {
  return (
    <aside className="aside">
      <div className="pull">
        <h4>Run every door, every guestlist, every event — from one place.</h4>
        <p>
          Check guests in, track attendance, and manage event access across all
          of your organizations.
        </p>
        <div className="trust">
          <div className="ti">
            <span className="dot" />
            Multi-organization access
          </div>
          <div className="ti">
            <span className="dot" />
            Role-based permissions
          </div>
          <div className="ti">
            <span className="dot" />
            Secure check-ins
          </div>
        </div>
      </div>
    </aside>
  );
}

const EMAIL = "alex@company.com";

/* ============== Screens ============== */
function SignIn({ mobile }) {
  const [show, setShow] = useState(false);
  return (
    <Card>
      <h3>Sign in</h3>
      <p className="lede">Welcome back to Runsheet.</p>
      <Button full size="lg">
        <I.google width="16" height="16" />
        Continue with Google
      </Button>
      <div className="or">or</div>
      <Field label="Email">
        <Input
          type="email"
          icon={<I.mail width="15" height="15" />}
          placeholder="alex@company.com"
          defaultValue={EMAIL}
        />
      </Field>
      <Field label="Password" right={<a>Forgot password?</a>}>
        <Input
          type={show ? "text" : "password"}
          icon={<I.lock width="15" height="15" />}
          defaultValue="••••••••••••"
          suffix={
            <button
              onClick={() => setShow(!show)}
              aria-label={show ? "Hide" : "Show"}
            >
              {show ? (
                <I.eyeoff width="15" height="15" />
              ) : (
                <I.eye width="15" height="15" />
              )}
            </button>
          }
        />
      </Field>
      <Button variant="primary" full size="lg" style={{ marginTop: 6 }}>
        Sign in
      </Button>
      <div className="card-foot row">
        <span>
          New here? <a>Create account</a>
        </span>
        <a>Need help?</a>
      </div>
    </Card>
  );
}

function CreateAccount() {
  return (
    <Card size="wide">
      <h3>Create account</h3>
      <p className="lede">Start managing your events with Runsheet.</p>
      <Button full size="lg">
        <I.google width="16" height="16" />
        Continue with Google
      </Button>
      <div className="or">or</div>
      <Field label="Full name">
        <Input
          icon={<I.user width="15" height="15" />}
          placeholder="Alex Carter"
        />
      </Field>
      <Field label="Work email">
        <Input
          type="email"
          icon={<I.mail width="15" height="15" />}
          placeholder="alex@company.com"
        />
      </Field>
      <Field label="Password" hint="At least 8 characters.">
        <Input
          type="password"
          icon={<I.lock width="15" height="15" />}
          placeholder="Create a password"
        />
      </Field>
      <p
        style={{
          fontSize: 12,
          color: "var(--text-3)",
          margin: "4px 0 14px",
          lineHeight: 1.5,
        }}
      >
        By continuing, you agree to Runsheet's{" "}
        <a style={{ color: "var(--accent-fg)", fontWeight: 500 }}>Terms</a> and{" "}
        <a style={{ color: "var(--accent-fg)", fontWeight: 500 }}>
          Privacy Policy
        </a>
        .
      </p>
      <Button variant="primary" full size="lg">
        Create account
      </Button>
      <div className="card-foot">
        Already have an account? <a>Sign in</a>
      </div>
    </Card>
  );
}

function ForgotPassword() {
  return (
    <Card>
      <h3>Reset password</h3>
      <p className="lede">
        Enter your email and we'll send reset instructions.
      </p>
      <Field label="Email">
        <Input
          type="email"
          icon={<I.mail width="15" height="15" />}
          placeholder="alex@company.com"
          defaultValue={EMAIL}
          autoFocus
        />
      </Field>
      <Button variant="primary" full size="lg">
        Send reset link
      </Button>
      <div className="card-foot">
        <a>
          <I.chevl width="13" height="13" style={{ verticalAlign: -2 }} /> Back
          to sign in
        </a>
      </div>
    </Card>
  );
}

function ForgotConfirm() {
  return (
    <Card crest={false}>
      <Burst tone="default" icon={<I.mail width="26" height="26" />} />
      <h3>Check your email</h3>
      <p className="lede">
        If an account exists for <strong>{EMAIL}</strong>, we'll send reset
        instructions.
      </p>
      <Button full size="lg">
        <I.chevl width="14" height="14" />
        Back to sign in
      </Button>
      <div className="card-foot">
        Didn't get it? Check spam, or <a>try a different email</a>.
      </div>
    </Card>
  );
}

function ResetPassword() {
  const [show, setShow] = useState(false);
  return (
    <Card>
      <h3>Create new password</h3>
      <p className="lede">
        Choose a strong password you don't use anywhere else.
      </p>
      <Field label="New password">
        <Input
          type={show ? "text" : "password"}
          icon={<I.lock width="15" height="15" />}
          placeholder="At least 8 characters"
          focus
          suffix={
            <button
              onClick={() => setShow(!show)}
              aria-label={show ? "Hide" : "Show"}
            >
              {show ? (
                <I.eyeoff width="15" height="15" />
              ) : (
                <I.eye width="15" height="15" />
              )}
            </button>
          }
        />
      </Field>
      <Field label="Confirm password">
        <Input
          type={show ? "text" : "password"}
          icon={<I.lock width="15" height="15" />}
          placeholder="Re-enter password"
        />
      </Field>
      <Button variant="primary" full size="lg" style={{ marginTop: 4 }}>
        Reset password
      </Button>
    </Card>
  );
}

function ResetSuccess() {
  return (
    <Card crest={false}>
      <Burst tone="ok" icon={<I.check width="28" height="28" />} />
      <h3>Password updated</h3>
      <p className="lede">You can now sign in with your new password.</p>
      <Button variant="primary" full size="lg">
        Back to sign in
        <I.arr width="14" height="14" />
      </Button>
    </Card>
  );
}

const ORGS = [
  {
    id: "acme",
    name: "Acme Events",
    role: "Owner",
    initials: "AE",
    grad: "a1",
  },
  {
    id: "ns",
    name: "Northstar Studio",
    role: "Admin",
    initials: "NS",
    grad: "a2",
  },
  {
    id: "bo",
    name: "Brightline Operations",
    role: "Member",
    initials: "BO",
    grad: "a3",
  },
];
function ChooseOrg({ mobile }) {
  const [sel, setSel] = useState("acme");
  const chosen = ORGS.find((o) => o.id === sel);
  return (
    <Card size="wide" crest={false}>
      <h3>Choose organization</h3>
      <p className="lede">Select the workspace you want to continue to.</p>
      <div className="org-list">
        {ORGS.map((o) => (
          <button
            key={o.id}
            className={`org ${sel === o.id ? "sel" : ""}`}
            onClick={() => setSel(o.id)}
          >
            <Avatar
              initials={o.initials}
              gradient={o.grad}
              size={mobile ? 40 : 36}
            />
            <div className="body">
              <div className="nm">{o.name}</div>
              <div className="role">{o.role}</div>
            </div>
            <I.check className="ck" width="18" height="18" />
          </button>
        ))}
      </div>
      <Button
        variant="primary"
        full
        size="lg"
        style={{ marginTop: 18 }}
        disabled={!sel}
      >
        Continue{chosen ? ` to ${chosen.name}` : ""}
        <I.arr width="14" height="14" />
      </Button>
      <div className="card-foot row">
        <a>Create organization</a>
        <a>Sign out</a>
      </div>
    </Card>
  );
}

function CreateOrg() {
  return (
    <Card>
      <h3>Create organization</h3>
      <p className="lede">Set up your workspace.</p>
      <Field label="Organization name">
        <Input
          icon={<I.build width="15" height="15" />}
          placeholder="Brightline Operations"
          focus
          autoFocus
        />
      </Field>
      <Field
        label="Workspace URL"
        optional
        hint="Used in invite and share links."
      >
        <div className="slug">
          <span className="pf">app.runsheet.events/</span>
          <input placeholder="brightline-ops" />
        </div>
      </Field>
      <Button variant="primary" full size="lg" style={{ marginTop: 6 }}>
        Create organization
      </Button>
      <div className="card-foot">
        <a>
          <I.chevl width="13" height="13" style={{ verticalAlign: -2 }} /> Back
        </a>
      </div>
    </Card>
  );
}

function InviteAccept({ loggedIn = true }) {
  return (
    <Card size="wide" crest={false}>
      <div className="invite-hd">
        <Avatar initials="NS" gradient="a2" size={42} />
        <div style={{ flex: 1 }}>
          <div className="nm">Northstar Studio</div>
          <div className="sub">Invited by Emma Johnson</div>
        </div>
        <span className="role">Admin</span>
      </div>
      <h3>You've been invited</h3>
      <p className="lede">Join Northstar Studio as an Admin.</p>
      <div className="invite-meta">
        <div className="row">
          <span className="k">Organization</span>
          <span className="v">Northstar Studio</span>
        </div>
        <div className="row">
          <span className="k">Inviter</span>
          <span className="v">Emma Johnson</span>
        </div>
        <div className="row">
          <span className="k">Role</span>
          <span className="v">Admin</span>
        </div>
        <div className="row">
          <span className="k">Sent to</span>
          <span className="v">{EMAIL}</span>
        </div>
      </div>
      {loggedIn ? (
        <Button variant="primary" full size="lg">
          Accept invite
          <I.arr width="14" height="14" />
        </Button>
      ) : (
        <>
          <Button variant="primary" full size="lg">
            Sign in to accept
          </Button>
          <div className="card-foot">
            No account yet? <a>Create account</a>
          </div>
        </>
      )}
    </Card>
  );
}

function InviteUnavailable() {
  return (
    <Card crest={false}>
      <Burst tone="err" icon={<I.warn width="26" height="26" />} />
      <h3>Invite unavailable</h3>
      <p className="lede">
        This invite may have expired or been revoked. Ask the workspace owner to
        send you a new one.
      </p>
      <Button variant="primary" full size="lg">
        Back to sign in
      </Button>
    </Card>
  );
}

function FormState({ kind }) {
  if (kind === "loading") {
    return (
      <Card>
        <h3>Sign in</h3>
        <p className="lede">Welcome back to Runsheet.</p>
        <Button full size="lg" disabled>
          <I.google width="16" height="16" />
          Continue with Google
        </Button>
        <div className="or">or</div>
        <Field label="Email">
          <Input
            type="email"
            icon={<I.mail width="15" height="15" />}
            defaultValue={EMAIL}
            disabled
          />
        </Field>
        <Field label="Password" right={<a>Forgot password?</a>}>
          <Input
            type="password"
            icon={<I.lock width="15" height="15" />}
            defaultValue="••••••••••••"
            disabled
          />
        </Field>
        <Button
          variant="primary"
          full
          size="lg"
          loading
          style={{ marginTop: 6 }}
        >
          Signing in…
        </Button>
        <div className="card-foot row">
          <span>
            New here? <a>Create account</a>
          </span>
          <a>Need help?</a>
        </div>
      </Card>
    );
  }
  // error
  return (
    <Card>
      <h3>Sign in</h3>
      <p className="lede">Welcome back to Runsheet.</p>
      <Alert tone="err">
        <b>We couldn't sign you in.</b> Check your email and password.
      </Alert>
      <Button full size="lg">
        <I.google width="16" height="16" />
        Continue with Google
      </Button>
      <div className="or">or</div>
      <Field label="Email" error="Enter a valid email address.">
        <Input
          type="email"
          icon={<I.mail width="15" height="15" />}
          defaultValue="alex@company"
          invalid
        />
      </Field>
      <Field
        label="Password"
        right={<a>Forgot password?</a>}
        error="Password is required."
      >
        <Input
          type="password"
          icon={<I.lock width="15" height="15" />}
          placeholder="Your password"
          invalid
        />
      </Field>
      <Button variant="primary" full size="lg" style={{ marginTop: 6 }}>
        Sign in
      </Button>
      <div className="card-foot row">
        <span>
          New here? <a>Create account</a>
        </span>
        <a>Need help?</a>
      </div>
    </Card>
  );
}

/* ============== Screen registry ============== */
const SCREENS = [
  {
    id: "signin",
    label: "Sign in",
    group: "Authenticate",
    desktop: true,
    mobile: true,
    topRight: "Need help?",
    aside: true,
    render: (p) => <SignIn {...p} />,
  },
  {
    id: "signup",
    label: "Create account",
    group: "Authenticate",
    desktop: true,
    mobile: false,
    topRight: "Have an account? Sign in",
    aside: true,
    render: () => <CreateAccount />,
  },
  {
    id: "forgot",
    label: "Forgot password",
    group: "Authenticate",
    desktop: true,
    mobile: false,
    topRight: "Need help?",
    aside: false,
    render: () => <ForgotPassword />,
  },
  {
    id: "forgot-sent",
    label: "Forgot password — sent",
    group: "Authenticate",
    desktop: true,
    mobile: false,
    topRight: "Need help?",
    aside: false,
    render: () => <ForgotConfirm />,
  },
  {
    id: "reset",
    label: "Reset password",
    group: "Authenticate",
    desktop: true,
    mobile: false,
    topRight: "Need help?",
    aside: false,
    render: () => <ResetPassword />,
  },
  {
    id: "reset-ok",
    label: "Reset password — success",
    group: "Authenticate",
    desktop: true,
    mobile: false,
    topRight: "Need help?",
    aside: false,
    render: () => <ResetSuccess />,
  },
  {
    id: "choose-org",
    label: "Choose organization",
    group: "Workspace",
    desktop: true,
    mobile: true,
    topRight: "Sign out",
    aside: false,
    render: (p) => <ChooseOrg {...p} />,
  },
  {
    id: "create-org",
    label: "Create organization",
    group: "Workspace",
    desktop: true,
    mobile: false,
    topRight: "Sign out",
    aside: false,
    render: () => <CreateOrg />,
  },
  {
    id: "invite",
    label: "Invite acceptance",
    group: "Invite",
    desktop: true,
    mobile: false,
    topRight: "Signed in as " + EMAIL,
    aside: false,
    render: () => <InviteAccept loggedIn={true} />,
  },
  {
    id: "invite-out",
    label: "Invite — sign in to accept",
    group: "Invite",
    desktop: true,
    mobile: false,
    topRight: "Need help?",
    aside: false,
    render: () => <InviteAccept loggedIn={false} />,
  },
  {
    id: "invite-bad",
    label: "Invite unavailable",
    group: "Invite",
    desktop: true,
    mobile: false,
    topRight: "Need help?",
    aside: false,
    render: () => <InviteUnavailable />,
  },
  {
    id: "loading",
    label: "Form — loading",
    group: "States",
    desktop: true,
    mobile: false,
    topRight: "Need help?",
    aside: false,
    render: () => <FormState kind="loading" />,
  },
  {
    id: "error",
    label: "Form — error",
    group: "States",
    desktop: true,
    mobile: false,
    topRight: "Need help?",
    aside: false,
    render: () => <FormState kind="error" />,
  },
];
const GROUPS = ["Authenticate", "Workspace", "Invite", "States"];

/* ============== App ============== */
function App() {
  const [id, setId] = useState("signin");
  const [viewport, setViewport] = useState("desktop");
  const [withAside, setWithAside] = useState(true);

  const screen = SCREENS.find((s) => s.id === id) || SCREENS[0];

  // If switching to mobile and current screen has no mobile, fall back
  useEffect(() => {
    if (viewport === "mobile" && !screen.mobile) {
      const m = SCREENS.find((s) => s.mobile);
      if (m) setId(m.id);
    }
  }, [viewport]);

  // ←/→ within current viewport's available screens
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.matches("input, textarea")) return;
      const list = SCREENS.filter((s) =>
        viewport === "mobile" ? s.mobile : s.desktop,
      );
      const idx = list.findIndex((s) => s.id === id);
      if (idx < 0) return;
      if (e.key === "ArrowRight") setId(list[(idx + 1) % list.length].id);
      if (e.key === "ArrowLeft")
        setId(list[(idx - 1 + list.length) % list.length].id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [id, viewport]);

  const showAside = viewport === "desktop" && withAside && screen.aside;
  const key = `${id}.${viewport}.${showAside}`;

  return (
    <div className="app">
      <aside className="rail">
        <div className="rh">
          <div className="mk">A</div>
          <div className="nm">Runsheet</div>
          <span className="tag">MVP</span>
        </div>
        <div className="rb">
          <div className="lab">Viewport</div>
          <div className="seg">
            <button
              className={viewport === "desktop" ? "on" : ""}
              onClick={() => setViewport("desktop")}
            >
              <I.monitor width="12" height="12" />
              Desktop
            </button>
            <button
              className={viewport === "mobile" ? "on" : ""}
              onClick={() => setViewport("mobile")}
            >
              <I.phone width="12" height="12" />
              Mobile
            </button>
          </div>
          {viewport === "desktop" && (
            <>
              <div className="lab">Brand panel</div>
              <div className="seg">
                <button
                  className={!withAside ? "on" : ""}
                  onClick={() => setWithAside(false)}
                >
                  Off
                </button>
                <button
                  className={withAside ? "on" : ""}
                  onClick={() => setWithAside(true)}
                >
                  On
                </button>
              </div>
            </>
          )}
          {GROUPS.map((g) => {
            const items = SCREENS.filter(
              (s) =>
                s.group === g && (viewport === "mobile" ? s.mobile : s.desktop),
            );
            if (!items.length) return null;
            return (
              <div key={g}>
                <div className="lab">{g}</div>
                {items.map((s, i) => (
                  <button
                    key={s.id}
                    className={`item ${id === s.id ? "on" : ""}`}
                    onClick={() => setId(s.id)}
                  >
                    <span className="ix">{id === s.id ? "●" : "○"}</span>
                    {s.label}
                  </button>
                ))}
              </div>
            );
          })}
        </div>
        <div className="ft">
          Use <kbd>←</kbd> <kbd>→</kbd> to step through screens.
        </div>
      </aside>

      <div className="stage">
        <Shell
          topRight={screen.topRight}
          withAside={showAside}
          viewport={viewport}
        >
          <div key={key} className="anim">
            {screen.render({ mobile: viewport === "mobile" })}
          </div>
        </Shell>
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
