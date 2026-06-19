// Billing frames v2 — everything inside dashboard, new plan catalog.

// ═════════════════════════════════════════════════════════════
// PRICING — inside dashboard (Settings > Plans & pricing)
// ═════════════════════════════════════════════════════════════
const PricingPageInner = ({ currentPlan = 'pro', yearly = true, audience = 'authenticated' }) => (
  <div className="page wide">
    <header className="page-head">
      <h1>Plans &amp; pricing</h1>
      <p className="sub">
        Start free. Upgrade when your event operations become serious. Choose a plan based on event size, active events and team needs — all prices in EUR, excluding VAT.
      </p>
    </header>

    {audience === 'authenticated' && <SettingsTabs active="plans" />}

    <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24 }}>
      <div>
        <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 2 }}>Billing interval</div>
        <div style={{ fontSize: 12, color: 'var(--text-3)' }}>Save 20% with yearly billing.</div>
      </div>
      <div style={{ flex: 1 }}></div>
      <BillingToggle yearly={yearly} />
    </div>

    <div className="plan-grid">
      {PLANS.filter(p => p.id !== 'enterprise').map(p => (
        <PricingCard key={p.id} p={p} yearly={yearly} audience={audience} currentPlan={currentPlan} />
      ))}
    </div>

    <div style={{ margin: '20px 0 28px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14, fontSize: 11.5, color: 'var(--text-3)' }}>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><I n="stripe" w={11}/> Billing handled securely by Stripe</span>
      <span>·</span>
      <span>EUR, excl. VAT</span>
      <span>·</span>
      <span>Switch or cancel anytime</span>
    </div>

    {/* Enterprise call-out */}
    <div style={{ marginTop: 8 }}>
      <EnterpriseCard />
    </div>

    {/* Comparison */}
    <section className="section">
      <div className="section-h">
        <span className="t">Compare all features</span>
        <span className="helper">Every limit and feature, side by side.</span>
      </div>
      <ComparisonTable yearly={yearly} />
    </section>
  </div>
);

const FramePricingDesktop = () => (
  <AppShell crumbs={['Attendoor HQ', 'Settings', 'Plans & pricing']} settingsActive="plans">
    <PricingPageInner currentPlan="pro" yearly audience="authenticated" />
  </AppShell>
);

const FramePricingMonthly = () => (
  <AppShell crumbs={['Attendoor HQ', 'Settings', 'Plans & pricing']} settingsActive="plans">
    <PricingPageInner currentPlan="free" yearly={false} audience="authenticated" />
  </AppShell>
);

const FramePricingPublic = () => (
  <AppShell crumbs={['Attendoor HQ', 'Settings', 'Plans & pricing']} settingsActive="plans">
    <PricingPageInner currentPlan={null} yearly audience="public" />
  </AppShell>
);

// ═════════════════════════════════════════════════════════════
// WORKSPACE > BILLING — states
// ═════════════════════════════════════════════════════════════
const BillingPage = ({ state = 'active' }) => {
  // state: 'active' | 'free' | 'past-due' | 'over-limit' | 'readonly' | 'loading' | 'no-stripe' | 'scale' | 'stripe-error'
  const isPastDue = state === 'past-due';
  const isOverLimit = state === 'over-limit';
  const isFree = state === 'free';
  const isReadonly = state === 'readonly';
  const isLoading = state === 'loading';
  const isNoStripe = state === 'no-stripe';
  const isScale = state === 'scale';
  const isStripeError = state === 'stripe-error';
  const planKey = isFree ? 'free' : (isScale ? 'scale' : 'pro');
  const plan = planById(planKey);

  const usage = isOverLimit
    ? [
        { l: 'Active events', u: 3, m: 'Unlimited', help: null },
        { l: 'Largest event attendees', u: 684, m: 750, help: 'Mainstage Fest 2026' },
        { l: 'Guestlists in largest event', u: 6, m: 10 },
        { l: 'Order workflows in largest event', u: 3, m: 5 },
        { l: 'Submitted orders in largest event', u: 34, m: 25, state: 'over', help: 'Existing orders stay accessible — new submissions for this event may be blocked' },
        { l: 'Workspace users', u: 8, m: 'Unlimited' },
      ]
    : isScale
      ? [
          { l: 'Active events', u: 12, m: 'Unlimited' },
          { l: 'Largest event attendees', u: '3,420', m: '5,000', help: 'Amsterdam Tech Summit 2026' },
          { l: 'Guestlists in largest event', u: 18, m: 'Unlimited' },
          { l: 'Order workflows in largest event', u: 14, m: 25 },
          { l: 'Submitted orders in largest event', u: '2,850', m: '5,000' },
          { l: 'Workspace users', u: 42, m: 'Unlimited' },
        ]
      : isFree
        ? [
            { l: 'Active events', u: 1, m: 1, state: 'limit' },
            { l: 'Largest event attendees', u: 42, m: 50, help: 'Product Launch Night' },
            { l: 'Guestlists in largest event', u: 2, m: 2, state: 'limit' },
            { l: 'Order workflows in largest event', u: 1, m: 1, state: 'limit' },
            { l: 'Submitted orders in largest event', u: 18, m: 25 },
            { l: 'Workspace users', u: 1, m: 1, state: 'limit' },
          ]
        : [
            { l: 'Active events', u: 3, m: 'Unlimited' },
            { l: 'Largest event attendees', u: 684, m: 750, help: 'Mainstage Fest 2026' },
            { l: 'Guestlists in largest event', u: 6, m: 10 },
            { l: 'Order workflows in largest event', u: 3, m: 5 },
            { l: 'Submitted orders in largest event', u: 18, m: 25 },
            { l: 'Workspace users', u: 8, m: 'Unlimited' },
          ];

  return (
    <div className="page">
      <header className="page-head">
        <h1>Settings</h1>
        <p className="sub">Manage your plan, usage, and payment for Attendoor&nbsp;HQ.</p>
      </header>

      <SettingsTabs active="billing" />

      {/* ── Banners ── */}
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

      {isOverLimit && (
        <div className="banner warn" style={{ marginBottom: 24 }}>
          <div className="ico"><svg width="16" height="16"><use href="#ic-warn"/></svg></div>
          <div>
            <div className="t">Your workspace is over the limits of the current plan</div>
            <p className="d">Existing data remains available. Some new resources may be blocked until you upgrade or reduce usage. Check-in, QR scanning, attendee lookup and exports continue to work normally during live events.</p>
          </div>
          <div className="ax">
            <button className="btn">View usage</button>
            <button className="btn primary">Upgrade to Scale</button>
          </div>
        </div>
      )}

      {isStripeError && (
        <div className="banner danger" style={{ marginBottom: 24 }}>
          <div className="ico"><svg width="16" height="16"><use href="#ic-warn"/></svg></div>
          <div>
            <div className="t">We could not open the billing portal</div>
            <p className="d">Stripe returned an error while creating your portal session. Your subscription is unaffected. Try again in a moment, or contact support if this keeps happening.</p>
          </div>
          <div className="ax">
            <button className="btn">Contact support</button>
            <button className="btn primary">Try again</button>
          </div>
        </div>
      )}

      {isReadonly && (
        <div className="banner info" style={{ marginBottom: 24 }}>
          <div className="ico"><svg width="16" height="16"><use href="#ic-lock"/></svg></div>
          <div>
            <div className="t">You can view billing, but only an owner can manage the subscription</div>
            <p className="d">Ask a workspace owner to change the plan or update payment details. You can still see usage and current limits.</p>
          </div>
        </div>
      )}

      {isFree && !isReadonly && (
        <div className="banner info" style={{ marginBottom: 24 }}>
          <div className="ico"><svg width="16" height="16"><use href="#ic-spark"/></svg></div>
          <div>
            <div className="t">A few Free limits are reached</div>
            <p className="d">Existing data stays available. Upgrade to Pro for unlimited active events, unlimited workspace users, custom branding and 750 attendees per event.</p>
          </div>
          <div className="ax">
            <button className="btn primary">Upgrade to Pro</button>
          </div>
        </div>
      )}

      {/* ── Current plan ── */}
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
            <div style={{ padding: '0 22px 18px', display: 'flex', gap: 40 }}>
              {[0,1,2,3].map(i => (
                <div key={i}><div className="sk" style={{ width: 80, height: 11, marginBottom: 6 }}></div><div className="sk" style={{ width: 110, height: 13 }}></div></div>
              ))}
            </div>
          </div>
        ) : (
          <div className="card">
            <div style={{ padding: '22px 22px 18px', display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <div style={{ fontSize: 20, fontWeight: 600, letterSpacing: '-0.018em' }}>{plan.name}</div>
              <StatusBadge status={isPastDue ? 'Past due' : isFree ? 'Free' : isOverLimit ? 'Over limit' : 'Active'} />
              {!isFree && <span className="chip">{isPastDue ? 'Monthly' : 'Yearly'}</span>}
              <div style={{ flex: 1 }}></div>
              {isFree ? (
                <>
                  <span className="link" style={{ fontSize: 12.5, color: 'var(--text-2)', marginRight: 6 }}>Compare all plans</span>
                  <button className="btn primary" disabled={isReadonly}>Upgrade plan</button>
                </>
              ) : (
                <>
                  <button className="btn" disabled={isReadonly}>Change plan</button>
                  <button className="btn primary" disabled={isReadonly}>Manage billing</button>
                </>
              )}
            </div>
            <div style={{ padding: '16px 22px 20px', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', columnGap: 24, rowGap: 14, borderTop: '1px solid var(--border-1)' }}>
              <div>
                <div style={{ fontSize: 10.5, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6, fontWeight: 600 }}>Price</div>
                <div style={{ fontSize: 13, color: 'var(--text-1)', fontWeight: 500 }} className="eur">
                  {isFree
                    ? <>€0<span style={{ color: 'var(--text-3)', fontWeight: 400 }}> · forever</span></>
                    : <>€{isPastDue ? plan.mo : plan.yr} / mo<span style={{ color: 'var(--text-3)', fontWeight: 400 }}> · billed {isPastDue ? 'monthly' : 'yearly'}</span></>}
                </div>
              </div>
              <div>
                <div style={{ fontSize: 10.5, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6, fontWeight: 600 }}>{isFree ? 'Billing' : isPastDue ? 'Next retry' : 'Next renewal'}</div>
                <div style={{ fontSize: 13, color: 'var(--text-1)', fontWeight: 500 }}>
                  {isFree
                    ? <span style={{ color: 'var(--text-2)', fontWeight: 400 }}>No payment method required</span>
                    : isPastDue
                      ? <span style={{ color: 'var(--danger)' }}>3 May 2026 · retrying</span>
                      : '14 Mar 2027'}
                </div>
              </div>
              <div>
                <div style={{ fontSize: 10.5, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6, fontWeight: 600 }}>Billed to</div>
                <div style={{ fontSize: 13, color: 'var(--text-1)', fontWeight: 500 }}>
                  {isFree ? <span style={{ color: 'var(--text-3)', fontWeight: 400 }}>—</span> : 'billing@attendoor.com'}
                </div>
              </div>
              <div>
                <div style={{ fontSize: 10.5, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6, fontWeight: 600 }}>Payment method</div>
                <div style={{ fontSize: 13, color: 'var(--text-1)', fontWeight: 500, display: 'flex', alignItems: 'center', gap: 6 }}>
                  {isFree || isNoStripe
                    ? <span style={{ color: 'var(--text-3)', fontWeight: 400 }}>{isFree ? 'None' : 'No card on file'}</span>
                    : <><span className="card-brand">VISA</span>·· 4242</>}
                </div>
              </div>
            </div>
          </div>
        )}

        {isReadonly && (
          <p style={{ margin: '10px 2px 0', fontSize: 11.5, color: 'var(--text-3)' }}>
            You can view billing, but only a workspace owner can manage the subscription.
          </p>
        )}
      </section>

      {/* ── Usage ── */}
      <section className="section">
        <div className="section-h">
          <span className="t">Usage this period</span>
          <span className="helper">Based on activity from 14 Mar 2026 onward.</span>
          <div className="grow"></div>
          <span className="link">View detailed usage</span>
        </div>
        <div className="card">
          <div className="usage">
            {usage.map((u, i) => (
              <UsageRow key={i} label={u.l} used={u.u} limit={u.m} state={u.state} help={u.help} />
            ))}
          </div>
        </div>
      </section>

      {/* ── Plan limits ── */}
      <section className="section">
        <div className="section-h">
          <span className="t">Your plan includes</span>
          <span className="helper">{plan.name} plan limits.</span>
          <div className="grow"></div>
          <span className="link">Compare all plans →</span>
        </div>
        <div className="card">
          <LimitsList plan={planKey} />
        </div>
      </section>

      {/* ── Payment & invoices ── */}
      <section className="section">
        <div className="section-h">
          <span className="t">Payment &amp; invoices</span>
          <span className="helper">{isFree ? 'Available after upgrading.' : 'Payment method, invoices and cancellation are managed securely through Stripe.'}</span>
        </div>
        <div className="card">
          {isFree ? (
            <div className="card-row">
              <div className="row-label">
                <p className="lab">No billing customer yet</p>
                <p className="help">Invoices and payment methods appear after upgrading to a paid plan. Free workspaces don't create a Stripe customer.</p>
              </div>
              <div className="row-control">
                <button className="btn">View plans</button>
              </div>
            </div>
          ) : (
            <div className="card-row">
              <div className="row-label">
                <p className="lab">Payment method &amp; invoices</p>
                <p className="help">Payment method, billing email, tax IDs and downloadable invoices are managed securely through the Stripe billing portal.</p>
              </div>
              <div className="row-control">
                <button className="btn" disabled={isReadonly}>
                  <svg width="12" height="12" style={{ marginRight: 2 }}><use href="#ic-ext"/></svg>Open billing portal
                </button>
              </div>
            </div>
          )}
          {!isFree && !isNoStripe && (
            <div style={{ padding: 0 }}>
              <div style={{ padding: '14px 22px 6px', display: 'flex', alignItems: 'baseline', borderTop: '1px solid var(--border-1)' }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-2)' }}>Recent invoices</span>
                <div style={{ flex: 1 }}></div>
                <span className="link" style={{ fontSize: 12 }}>View all in Stripe →</span>
              </div>
              <div className="invoices">
                {isPastDue && (
                  <div className="inv-row">
                    <div>
                      <div className="date">3 May 2026</div>
                      <div className="meta">INV-2026-0503 · {plan.name} monthly · retrying</div>
                    </div>
                    <div className="amt eur">€59.00</div>
                    <div className="st"><span className="chip danger"><span className="dot"></span>Failed</span></div>
                    <button className="dl"><svg width="13" height="13"><use href="#ic-dl"/></svg></button>
                  </div>
                )}
                {[
                  ['14 Mar 2026', `INV-2026-0314 · ${plan.name} ${isPastDue ? 'monthly' : 'yearly'}`, isPastDue ? '€59.00' : `€${(plan.yr * 12).toLocaleString('en-GB')}.00`],
                  ['14 Mar 2025', 'INV-2025-0314 · Pro yearly', '€588.00'],
                  ['14 Mar 2024', 'INV-2024-0314 · Pro monthly', '€59.00'],
                ].map((r, i) => (
                  <div key={i} className="inv-row">
                    <div>
                      <div className="date">{r[0]}</div>
                      <div className="meta">{r[1]}</div>
                    </div>
                    <div className="amt eur">{r[2]}</div>
                    <div className="st"><span className="chip ok"><Tick/>Paid</span></div>
                    <button className="dl"><svg width="13" height="13"><use href="#ic-dl"/></svg></button>
                  </div>
                ))}
              </div>
            </div>
          )}
          {isNoStripe && !isFree && (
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

const FrameBillingActive = () => <AppShell crumbs={['Attendoor HQ', 'Settings', 'Billing & plan']}><BillingPage state="active" /></AppShell>;
const FrameBillingScale = () => <AppShell crumbs={['Attendoor HQ', 'Settings', 'Billing & plan']}><BillingPage state="scale" /></AppShell>;
const FrameBillingFree = () => <AppShell crumbs={['Attendoor HQ', 'Settings', 'Billing & plan']}><BillingPage state="free" /></AppShell>;
const FrameBillingPastDue = () => <AppShell crumbs={['Attendoor HQ', 'Settings', 'Billing & plan']}><BillingPage state="past-due" /></AppShell>;
const FrameBillingOverLimit = () => <AppShell crumbs={['Attendoor HQ', 'Settings', 'Billing & plan']}><BillingPage state="over-limit" /></AppShell>;
const FrameBillingReadonly = () => <AppShell crumbs={['Attendoor HQ', 'Settings', 'Billing & plan']}><BillingPage state="readonly" /></AppShell>;
const FrameBillingLoading = () => <AppShell crumbs={['Attendoor HQ', 'Settings', 'Billing & plan']}><BillingPage state="loading" /></AppShell>;
const FrameBillingStripeError = () => <AppShell crumbs={['Attendoor HQ', 'Settings', 'Billing & plan']}><BillingPage state="stripe-error" /></AppShell>;

Object.assign(window, {
  PricingPageInner, FramePricingDesktop, FramePricingMonthly, FramePricingPublic,
  BillingPage,
  FrameBillingActive, FrameBillingScale, FrameBillingFree, FrameBillingPastDue,
  FrameBillingOverLimit, FrameBillingReadonly, FrameBillingLoading, FrameBillingStripeError,
});
