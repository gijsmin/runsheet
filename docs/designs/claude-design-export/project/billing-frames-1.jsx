// Billing frames — desktop and mobile page layouts.
// Each Frame* component is an entire artboard.

// ═════════════════════════════════════════════════════════════
// 1. PRICING PAGE — DESKTOP
// ═════════════════════════════════════════════════════════════
const FramePricingDesktop = () => (
  <PublicShell>
    <div style={{ maxWidth: 1180, margin: '0 auto', padding: '64px 32px 80px' }}>
      <div style={{ textAlign: 'center', marginBottom: 36 }}>
        <h1 style={{ margin: '0 0 14px', fontSize: 36, fontWeight: 600, letterSpacing: '-0.025em', lineHeight: 1.1 }}>
          Start free. Upgrade when your event<br/>operations become serious.
        </h1>
        <p style={{ margin: '0 auto', maxWidth: 600, fontSize: 14, color: 'var(--text-3)', lineHeight: 1.55 }}>
          Choose a plan based on event size, active events, and team needs.<br/>Prices are shown excluding VAT.
        </p>
      </div>

      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 36 }}>
        <BillingToggle yearly />
      </div>

      <div className="plan-grid">
        {PLANS.map(p => <PricingCard key={p.id} p={p} yearly={true} />)}
      </div>

      <div style={{ margin: '20px 0 40px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, fontSize: 12, color: 'var(--text-3)' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><I n="stripe" w={12}/> Billing handled securely by Stripe</span>
        <span>·</span>
        <span>EUR, excl. VAT</span>
        <span>·</span>
        <span>Switch or cancel anytime</span>
      </div>

      <div style={{ marginTop: 48 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginBottom: 14 }}>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600, letterSpacing: '-0.015em' }}>Compare all features</h2>
          <span style={{ fontSize: 12.5, color: 'var(--text-3)' }}>Every limit and feature, side by side.</span>
        </div>
        <ComparisonTable yearly />
      </div>

      <div style={{ marginTop: 56, padding: '32px 28px', background: 'var(--surface)', border: '1px solid var(--border-2)', borderRadius: 14, display: 'grid', gridTemplateColumns: '1fr auto', alignItems: 'center', gap: 24 }}>
        <div>
          <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 4 }}>Need more than Business?</div>
          <div style={{ fontSize: 13, color: 'var(--text-3)', lineHeight: 1.55, maxWidth: 560 }}>
            Enterprise plans include SSO, custom contracts, hardware support for badges, RFID and scanners, and a dedicated onboarding team for complex multi-venue operations.
          </div>
        </div>
        <button className="btn lg">Talk to sales</button>
      </div>
    </div>
  </PublicShell>
);

// ═════════════════════════════════════════════════════════════
// 2. WORKSPACE > BILLING — NORMAL ACTIVE STATE (Pro, yearly)
// ═════════════════════════════════════════════════════════════
const BillingPage = ({ state = 'active' }) => {
  // state: 'active' | 'free' | 'past-due' | 'over-limit' | 'readonly' | 'loading' | 'no-stripe'
  const isPastDue = state === 'past-due';
  const isOverLimit = state === 'over-limit';
  const isFree = state === 'free';
  const isReadonly = state === 'readonly';
  const isLoading = state === 'loading';
  const isNoStripe = state === 'no-stripe';

  const usage = isOverLimit
    ? { events: [4, 'Unlimited'], att: [384, 2500], gl: [12, 'Unlimited'], wf: [9, 25], orders: [228, 250], admins: [4, 3] }
    : isFree
      ? { events: [1, 1], att: [42, 50], gl: [2, 2], wf: [1, 2], orders: [18, 25], admins: [1, 1] }
      : { events: [4, 'Unlimited'], att: [1842, 2500], gl: [12, 'Unlimited'], wf: [9, 25], orders: [228, 250], admins: [7, 10] };

  return (
    <div className="page">
      <header className="page-head">
        <h1>Settings</h1>
        <p className="sub">Manage your plan, usage, and payment for Attendoor&nbsp;HQ.</p>
      </header>

      <SettingsTabs active="billing" />

      {/* ── Past-due banner ── */}
      {isPastDue && (
        <div className="banner danger" style={{ marginBottom: 24 }}>
          <div className="ico"><svg width="16" height="16"><use href="#ic-warn"/></svg></div>
          <div>
            <div className="t">Payment failed</div>
            <p className="d">Your workspace is still operational, but billing needs attention. Your last invoice on <strong>3 May 2026</strong> was declined by your card issuer. Live event operations are not affected.</p>
          </div>
          <div className="ax">
            <button className="btn">Open billing portal</button>
            <button className="btn primary">Update payment method</button>
          </div>
        </div>
      )}

      {/* ── Over-limit banner ── */}
      {isOverLimit && (
        <div className="banner warn" style={{ marginBottom: 24 }}>
          <div className="ico"><svg width="16" height="16"><use href="#ic-warn"/></svg></div>
          <div>
            <div className="t">Your workspace is over the limits of the current plan</div>
            <p className="d">Existing data remains available. Some new resources may be blocked until you upgrade or reduce usage. Check-in, QR scanning, attendee lookup and exports continue to work normally during live events.</p>
          </div>
          <div className="ax">
            <button className="btn">View usage</button>
            <button className="btn primary">Upgrade plan</button>
          </div>
        </div>
      )}

      {/* ── Read-only banner ── */}
      {isReadonly && (
        <div className="banner info" style={{ marginBottom: 24 }}>
          <div className="ico"><svg width="16" height="16"><use href="#ic-lock"/></svg></div>
          <div>
            <div className="t">You can view billing, but only an owner can manage the subscription</div>
            <p className="d">Ask a workspace owner to change the plan or update payment details. You can still see usage and current limits.</p>
          </div>
        </div>
      )}

      {/* ─────── 1. Current plan ─────── */}
      <section className="section">
        <div className="section-h">
          <span className="t">Current plan</span>
          <span className="helper">Plan, billing interval, and next renewal.</span>
        </div>

        {isLoading ? (
          <div className="card">
            <div style={{ padding: 22, display: 'flex', alignItems: 'center', gap: 14 }}>
              <div className="sk" style={{ width: 60, height: 24 }}></div>
              <div className="sk" style={{ width: 84, height: 20 }}></div>
              <div style={{ flex: 1 }}></div>
              <div className="sk" style={{ width: 110, height: 28 }}></div>
              <div className="sk" style={{ width: 130, height: 30 }}></div>
            </div>
            <div style={{ padding: '0 22px 18px', display: 'flex', gap: 32 }}>
              <div><div className="sk" style={{ width: 80, height: 11, marginBottom: 6 }}></div><div className="sk" style={{ width: 110, height: 13 }}></div></div>
              <div><div className="sk" style={{ width: 80, height: 11, marginBottom: 6 }}></div><div className="sk" style={{ width: 110, height: 13 }}></div></div>
              <div><div className="sk" style={{ width: 80, height: 11, marginBottom: 6 }}></div><div className="sk" style={{ width: 110, height: 13 }}></div></div>
            </div>
          </div>
        ) : (
          <div className="card">
            <div style={{ padding: '22px 22px 16px', display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{ fontSize: 18, fontWeight: 600, letterSpacing: '-0.015em' }}>
                {isFree ? 'Free' : 'Pro'}
              </div>
              <StatusBadge status={isPastDue ? 'Past due' : isFree ? 'Free' : isOverLimit ? 'Over limit' : 'Active'} />
              {!isFree && <span className="chip">{ isPastDue ? 'Monthly' : 'Yearly' }</span>}
              <div style={{ flex: 1 }}></div>
              {!isFree && <button className="btn" disabled={isReadonly}>Change plan</button>}
              <button className={`btn primary`} disabled={isReadonly}>{isFree ? 'Upgrade plan' : 'Manage billing'}</button>
            </div>
            <div style={{ padding: '0 22px 20px', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 24, borderTop: '1px solid var(--border-1)', paddingTop: 16, marginTop: 4 }}>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 5 }}>Price</div>
                <div style={{ fontSize: 13, fontWeight: 500 }} className="eur">{isFree ? '€0' : '€99'}<span style={{ color: 'var(--text-3)', fontWeight: 400 }}>{isFree ? '' : ' / mo · billed yearly'}</span></div>
              </div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 5 }}>{isFree ? 'Trial ends' : 'Next renewal'}</div>
                <div style={{ fontSize: 13, fontWeight: 500 }}>{isFree ? '—' : isPastDue ? <span style={{ color: 'var(--danger)' }}>3 May 2026 · retrying</span> : '14 Mar 2027'}</div>
              </div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 5 }}>Billed to</div>
                <div style={{ fontSize: 13, fontWeight: 500 }}>{isFree ? '—' : 'billing@attendoor.com'}</div>
              </div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 5 }}>Payment method</div>
                <div style={{ fontSize: 13, fontWeight: 500, display: 'flex', alignItems: 'center', gap: 6 }}>
                  {isFree || isNoStripe ? <span style={{ color: 'var(--text-3)' }}>No card on file</span> : <><span style={{ display: 'inline-block', width: 24, height: 16, borderRadius: 3, background: 'linear-gradient(135deg, #1A1F71 0%, #2A3FB8 100%)' }}></span>VISA ·· 4242</>}
                </div>
              </div>
            </div>
          </div>
        )}

        <p style={{ margin: '10px 2px 0', fontSize: 11.5, color: 'var(--text-3)' }}>
          {isReadonly ? 'You can view billing, but only an owner can manage the subscription.' : 'Only workspace owners can change billing settings.'}
        </p>
      </section>

      {/* ─────── 2. Usage ─────── */}
      <section className="section">
        <div className="section-h">
          <span className="t">Usage this period</span>
          <span className="helper">Based on activity from 14 Mar 2026 onward.</span>
          <div className="grow"></div>
          <span className="link">View detailed usage</span>
        </div>
        <div className="card">
          <div className="usage">
            <UsageRow label="Active events" used={usage.events[0]} limit={usage.events[1]} />
            <UsageRow label="Largest event attendees" used={usage.att[0]} limit={usage.att[1]} state={isOverLimit ? 'over' : null} help={isOverLimit ? 'Mainstage Fest 2026 · existing attendees stay accessible' : 'Mainstage Fest 2026'} />
            <UsageRow label="Guestlists in largest event" used={usage.gl[0]} limit={usage.gl[1]} />
            <UsageRow label="Order workflows in largest event" used={usage.wf[0]} limit={usage.wf[1]} />
            <UsageRow label="Submitted orders in largest event" used={usage.orders[0]} limit={usage.orders[1]} state={!isFree && !isOverLimit ? 'warn' : null} />
            <UsageRow label="Admin users" used={usage.admins[0]} limit={usage.admins[1]} state={isOverLimit ? 'over' : null} />
          </div>
        </div>
      </section>

      {/* ─────── 3. Plan limits ─────── */}
      <section className="section">
        <div className="section-h">
          <span className="t">Your plan includes</span>
          <span className="helper">{isFree ? 'Free plan limits.' : 'Pro plan limits.'}</span>
          <div className="grow"></div>
          <span className="link">Compare all plans →</span>
        </div>
        <div className="card">
          <LimitsList plan={isFree ? 'free' : 'pro'} />
        </div>
      </section>

      {/* ─────── 4. Payment & invoices ─────── */}
      <section className="section">
        <div className="section-h">
          <span className="t">Payment &amp; invoices</span>
          <span className="helper">Managed by Stripe.</span>
        </div>
        <div className="card">
          <div className="card-row">
            <div className="row-label">
              <p className="lab">Payment method &amp; invoices</p>
              <p className="help">Payment method, billing email, tax IDs and downloadable invoices are managed securely through the Stripe billing portal.</p>
            </div>
            <div className="row-control">
              <button className="btn" disabled={isReadonly || isFree}><svg width="12" height="12" style={{ marginRight: 2 }}><use href="#ic-ext"/></svg>Open billing portal</button>
            </div>
          </div>
          {!isFree && !isNoStripe && (
            <>
              <div className="card-row stacked" style={{ display: 'block', padding: 0 }}>
                <div style={{ padding: '14px 22px 6px', display: 'flex', alignItems: 'baseline' }}>
                  <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-2)' }}>Recent invoices</span>
                  <div style={{ flex: 1 }}></div>
                  <span className="link" style={{ fontSize: 12 }}>View all in Stripe →</span>
                </div>
                <div className="invoices">
                  {[
                    ['14 Mar 2026', 'INV-2026-0314 · Pro yearly', '€1,188.00', 'Paid'],
                    ['14 Mar 2025', 'INV-2025-0314 · Pro yearly', '€1,188.00', 'Paid'],
                    ['14 Mar 2024', 'INV-2024-0314 · Essential yearly', '€468.00', 'Paid'],
                  ].map((r, i) => (
                    <div key={i} className="inv-row">
                      <div><div className="date">{r[0]}</div><div className="meta">{r[1]}</div></div>
                      <div className="amt eur">{r[2]}</div>
                      <div className="st"><span className="chip ok"><Tick/>{r[3]}</span></div>
                      <button className="dl"><svg width="13" height="13"><use href="#ic-dl"/></svg></button>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
          {(isFree || isNoStripe) && (
            <div className="card-row">
              <div className="row-label">
                <p className="lab" style={{ color: 'var(--text-3)', fontWeight: 400 }}>No invoices yet</p>
                <p className="help">Invoices will appear here after your first paid period.</p>
              </div>
              <div className="row-control"></div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

const FrameBillingActive = () => (
  <AppShell crumbs={['Attendoor HQ', 'Settings', 'Billing']}>
    <BillingPage state="active" />
  </AppShell>
);
const FrameBillingFree = () => (
  <AppShell crumbs={['Attendoor HQ', 'Settings', 'Billing']}>
    <BillingPage state="free" />
  </AppShell>
);
const FrameBillingPastDue = () => (
  <AppShell crumbs={['Attendoor HQ', 'Settings', 'Billing']}>
    <BillingPage state="past-due" />
  </AppShell>
);
const FrameBillingOverLimit = () => (
  <AppShell crumbs={['Attendoor HQ', 'Settings', 'Billing']}>
    <BillingPage state="over-limit" />
  </AppShell>
);
const FrameBillingReadonly = () => (
  <AppShell crumbs={['Attendoor HQ', 'Settings', 'Billing']}>
    <BillingPage state="readonly" />
  </AppShell>
);
const FrameBillingLoading = () => (
  <AppShell crumbs={['Attendoor HQ', 'Settings', 'Billing']}>
    <BillingPage state="loading" />
  </AppShell>
);
const FrameBillingNoStripe = () => (
  <AppShell crumbs={['Attendoor HQ', 'Settings', 'Billing']}>
    <BillingPage state="no-stripe" />
  </AppShell>
);

Object.assign(window, {
  FramePricingDesktop,
  FrameBillingActive, FrameBillingFree, FrameBillingPastDue, FrameBillingOverLimit,
  FrameBillingReadonly, FrameBillingLoading, FrameBillingNoStripe,
});
