// Billing frames v2 part 2 — change plan, success, mobile, inventory.

// ═════════════════════════════════════════════════════════════
// CHANGE PLAN — modal
// ═════════════════════════════════════════════════════════════
const ChangePlanContent = ({ currentPlan = 'pro', selected = 'scale', yearly = true, overLimitWarn = false }) => {
  const sel = planById(selected);
  const cur = planById(currentPlan);
  const isDowngrade = sel.rank < cur.rank;
  const isEnterprise = selected === 'enterprise';

  // Action button copy + helper note vary by action type.
  let ctaLabel = 'Continue to checkout';
  let ctaStyle = 'primary lg';
  let helperText = "You'll be redirected to Stripe Checkout. Card and tax details stay with Stripe — Attendoor never sees them directly.";
  if (isEnterprise) {
    ctaLabel = 'Contact us';
    helperText = 'Enterprise plans are quoted individually. Our European team usually replies within one business day.';
  } else if (isDowngrade) {
    ctaLabel = 'Schedule downgrade';
    helperText = "You'll review the change in the Stripe billing portal. The downgrade takes effect at the end of your current billing period.";
  }

  return (
    <>
      <div className="modal-head">
        <div style={{ flex: 1 }}>
          <h2>Change plan</h2>
          <p className="sub">You're on <strong>{cur.name}</strong>, {yearly ? 'yearly' : 'monthly'}. Upgrades apply immediately. Downgrades take effect at the end of the current billing period.</p>
        </div>
        <button className="icon-btn"><svg width="14" height="14"><use href="#ic-close"/></svg></button>
      </div>
      <div className="modal-body">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
          <span style={{ fontSize: 12.5, color: 'var(--text-3)' }}>All prices in EUR, excluding VAT.</span>
          <BillingToggle yearly={yearly} />
        </div>

        {overLimitWarn && (
          <div className="banner warn" style={{ marginBottom: 16 }}>
            <div className="ico"><svg width="16" height="16"><use href="#ic-warn"/></svg></div>
            <div>
              <div className="t">Switching to Free will exceed its limits</div>
              <p className="d">Existing data stays available, but new attendees, events, order workflows, or workspace users may be blocked until you reduce usage or upgrade again. The change applies at the end of your current billing period.</p>
            </div>
          </div>
        )}

        <div className="plan-pick">
          {PLANS.map(p => {
            const isCurrent = p.id === currentPlan;
            const isSel = !isCurrent && p.id === selected;
            const price = p.id === 'enterprise' ? 'Custom' : `€${yearly ? p.yr : p.mo}`;
            const meta = p.attendees === 'Custom'
              ? 'Custom limits · unlimited workspace users'
              : `Up to ${p.attendees} attendees · ${p.events === 'Unlimited' ? 'Unlimited' : p.events} active events · ${p.users === 'Unlimited' ? 'Unlimited' : p.users} workspace users`;
            return (
              <div key={p.id} className={`pp ${isSel ? 'on' : ''} ${isCurrent ? 'current' : ''}`}>
                <div className="rad"></div>
                <div>
                  <div className="nm">
                    {p.name}
                    {isCurrent && <span className="chip accent" style={{ fontSize: 10.5 }}>Current plan</span>}
                    {p.featured && !isCurrent && <span className="chip accent" style={{ fontSize: 10.5 }}>Most popular</span>}
                    {overLimitWarn && p.id === 'free' && <span className="warn-tag">Over limits</span>}
                  </div>
                  <div className="meta">{meta}</div>
                </div>
                <div className="pr">
                  {p.id === 'enterprise' ? (
                    <><div className="num">Custom</div><div className="per">from €499/mo</div></>
                  ) : (
                    <><div className="num eur">{price}</div><div className="per">/ mo · {yearly ? 'yearly' : 'monthly'}</div></>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="divider"></div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 16, alignItems: 'center' }}>
          <div className="note">
            <svg width="11" height="11"><use href="#ic-info"/></svg>
            <span>{helperText}</span>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn">Cancel</button>
            <button className={`btn ${ctaStyle}`}>{ctaLabel}{!isDowngrade && !isEnterprise && <svg width="12" height="12"><use href="#ic-arrow"/></svg>}</button>
          </div>
        </div>
      </div>
    </>
  );
};

const FrameChangePlan = () => (
  <AppShell crumbs={['Attendoor HQ', 'Settings', 'Billing & plan']}>
    <div style={{ position: 'relative', height: '100%' }}>
      <BillingPage state="active" />
      <div className="stage-modal">
        <div className="modal-card" style={{ maxWidth: 780 }}>
          <ChangePlanContent currentPlan="pro" selected="scale" yearly />
        </div>
      </div>
    </div>
  </AppShell>
);

const FrameChangePlanDowngrade = () => (
  <AppShell crumbs={['Attendoor HQ', 'Settings', 'Billing & plan']}>
    <div style={{ position: 'relative', height: '100%' }}>
      <BillingPage state="active" />
      <div className="stage-modal">
        <div className="modal-card" style={{ maxWidth: 780 }}>
          <ChangePlanContent currentPlan="pro" selected="free" yearly overLimitWarn />
        </div>
      </div>
    </div>
  </AppShell>
);

const FrameChangePlanEnterprise = () => (
  <AppShell crumbs={['Attendoor HQ', 'Settings', 'Billing & plan']}>
    <div style={{ position: 'relative', height: '100%' }}>
      <BillingPage state="active" />
      <div className="stage-modal">
        <div className="modal-card" style={{ maxWidth: 780 }}>
          <ChangePlanContent currentPlan="pro" selected="enterprise" yearly />
        </div>
      </div>
    </div>
  </AppShell>
);

// Free workspace upgrading — Free is always the implicit subscription.
const FrameChangePlanFreeUpgrade = () => (
  <AppShell crumbs={['Attendoor HQ', 'Settings', 'Billing & plan']}>
    <div style={{ position: 'relative', height: '100%' }}>
      <BillingPage state="free" />
      <div className="stage-modal">
        <div className="modal-card" style={{ maxWidth: 780 }}>
          <ChangePlanContent currentPlan="free" selected="pro" yearly />
        </div>
      </div>
    </div>
  </AppShell>
);

// ═════════════════════════════════════════════════════════════
// SUCCESS — desktop. Two variants: confirmed and pending.
// ═════════════════════════════════════════════════════════════
const SuccessPanel = ({ pending = false }) => (
  <>
    <div className="success-mark" style={{ background: pending ? 'var(--accent-soft)' : 'var(--ok-soft)', color: pending ? 'var(--accent-soft-fg)' : 'var(--ok)' }}>
      {pending
        ? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
        : <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5L20 7"/></svg>}
    </div>
    <h2>{pending ? 'Checkout confirmation pending' : 'Your plan is active'}</h2>
    <p className="sub">
      {pending
        ? <>We're confirming your subscription with Stripe. This usually takes a moment — your workspace stays operational throughout.</>
        : <>Your workspace has been upgraded to <strong>Pro</strong>. A confirmation invoice has been emailed to <strong>billing@attendoor.com</strong>.</>}
    </p>

    <div className="success-summary">
      <div className="ln"><span className="k">Plan</span><span className="v">Pro</span></div>
      <div className="ln"><span className="k">Billing interval</span><span className="v">Yearly</span></div>
      <div className="ln"><span className="k">Amount paid today</span><span className="v">{pending ? <span style={{ color: 'var(--text-3)' }}>Shown in Stripe receipt</span> : '€588, excl. VAT'}</span></div>
      <div className="ln"><span className="k">Current period ends</span><span className="v">{pending ? <span style={{ color: 'var(--text-3)' }}>Pending</span> : '14 March 2027'}</span></div>
      <div className="ln"><span className="k">Workspace</span><span className="v">Attendoor HQ</span></div>
    </div>

    <div className="success-actions">
      <button className="btn primary lg block">Continue to workspace <svg width="12" height="12"><use href="#ic-arrow"/></svg></button>
      <button className="btn lg block">Go to billing settings</button>
    </div>

    <div style={{ marginTop: 18, fontSize: 11.5, color: 'var(--text-3)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
      <I n="stripe" w={11}/> Payment handled securely by Stripe
    </div>
  </>
);

const FrameSuccessDesktop = () => (
  <AppShell crumbs={['Attendoor HQ', 'Settings', 'Billing & plan']}>
    <div style={{ background: 'var(--surface-2)', minHeight: '100%' }}>
      <div className="success-shell" style={{ minHeight: '100%' }}>
        <div className="success-card"><SuccessPanel /></div>
      </div>
    </div>
  </AppShell>
);

const FrameSuccessPending = () => (
  <AppShell crumbs={['Attendoor HQ', 'Settings', 'Billing & plan']}>
    <div style={{ background: 'var(--surface-2)', minHeight: '100%' }}>
      <div className="success-shell" style={{ minHeight: '100%' }}>
        <div className="success-card"><SuccessPanel pending /></div>
      </div>
    </div>
  </AppShell>
);

// ═════════════════════════════════════════════════════════════
// MOBILE PRICING
// ═════════════════════════════════════════════════════════════
const MobilePricing = ({ currentPlan = 'pro', audience = 'authenticated' }) => (
  <MobileShell title="Plans & pricing" meta={audience === 'authenticated' ? `Attendoor HQ · currently on ${planById(currentPlan).name}` : 'Attendoor'}>
    <div style={{ marginBottom: 16 }}>
      <h1 style={{ margin: '0 0 8px', fontSize: 20, fontWeight: 600, letterSpacing: '-0.018em', lineHeight: 1.22 }}>
        Start free. Upgrade when your event operations become serious.
      </h1>
      <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-3)', lineHeight: 1.55 }}>
        Choose a plan based on event size, active events and team needs. Prices excl. VAT.
      </p>
    </div>

    <div style={{ position: 'sticky', top: 0, zIndex: 5, background: 'var(--bg)', padding: '8px 0 10px', marginBottom: 6 }}>
      <div className="seg" style={{ width: '100%' }}>
        <button style={{ flex: 1, justifyContent: 'center' }}>Monthly</button>
        <button className="on" style={{ flex: 1, justifyContent: 'center' }}>Yearly <span className="save">−20%</span></button>
      </div>
    </div>

    {PLANS.filter(p => p.id !== 'enterprise').map(p => {
      const isCurrent = audience === 'authenticated' && p.id === currentPlan;
      const cta = ctaFor(p, { audience, currentPlan });
      return (
        <div key={p.id} className={`m-plan ${p.featured && !isCurrent ? 'featured' : ''} ${isCurrent ? 'is-current' : ''}`}>
          <div className="head">
            <div className="nm">{p.name}</div>
            {p.featured && !isCurrent && <span className="pop">Most popular</span>}
            {isCurrent && <span className="pop current">Current plan</span>}
          </div>
          <div className="bf">{p.bf}</div>
          <div className="price-row">
            <span className="cur">€</span>
            <span className="num eur">{p.yr}</span>
            <span className="per">/ mo</span>
            <span className="bill-meta">{p.yr === 0 ? '· no card required' : '· billed yearly'}</span>
          </div>
          <div className="stats">
            <div className="stat"><span className="num eur">{p.attendees}</span> {statLabel(p.attendees, 'attendee', 'attendees')}</div>
            <div className="stat"><span className="num eur">{p.events}</span> {statLabel(p.events, 'event', 'events')}</div>
            <div className="stat"><span className="num eur">{p.users}</span> {statLabel(p.users, 'user', 'users')}</div>
          </div>
          <ul className="feats">
            {p.feats.slice(0, 5).map((f, i) => <li key={i}><Tick/>{f}</li>)}
            {p.feats.length > 5 && <li style={{ color: 'var(--text-3)' }}>+ {p.feats.length - 5} more</li>}
          </ul>
          <div className="cta">
            <button className={`btn ${cta.style === 'current' ? 'disabled' : (cta.style || '')} block lg`} disabled={cta.style === 'current'}>
              {cta.label}
            </button>
          </div>
        </div>
      );
    })}

    {/* Enterprise on mobile */}
    <div className="m-plan" style={{ background: 'var(--surface-2)' }}>
      <div className="head">
        <div className="nm">Enterprise</div>
        <span className="chip" style={{ fontSize: 10, marginLeft: 'auto' }}>Custom · from €499/mo</span>
      </div>
      <div className="bf">For complex and high-volume event operations.</div>
      <ul className="feats" style={{ marginTop: 12 }}>
        <li><Tick/>Everything in Scale</li>
        <li><Tick/>SSO &amp; custom domain</li>
        <li><Tick/>Hardware / RFID / scanner support</li>
        <li><Tick/>Multi-venue &amp; multi-team portals</li>
        <li><Tick/>Custom SLA &amp; dedicated support</li>
      </ul>
      <div className="cta">
        <button className="btn primary block lg">Contact us</button>
      </div>
    </div>

    <div style={{ marginTop: 18, marginBottom: 8, fontSize: 13, fontWeight: 600 }}>Compare features</div>
    <div className="acc">
      {CMP_GROUPS.map((g, gi) => (
        <div key={gi} className={`acc-row ${gi === 0 ? 'open' : ''}`}>
          <div className="acc-h">
            <span>{g.name}</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span className="cnt">{g.rows.length} rows</span>
              <svg width="11" height="11" style={{ color: 'var(--text-3)', transform: gi === 0 ? 'rotate(180deg)' : 'none' }}><use href="#ic-chev-down"/></svg>
            </span>
          </div>
          {gi === 0 && (
            <div className="acc-body" style={{ display: 'block' }}>
              {g.rows.map((r, ri) => (
                <div key={ri} style={{ display: 'grid', gridTemplateColumns: '1.4fr repeat(4, 1fr)', columnGap: 6, padding: '6px 0', fontSize: 11, alignItems: 'center' }}>
                  <span style={{ color: 'var(--text-2)' }}>{r[0]}</span>
                  {r.slice(1).map((v, vi) => (
                    <span key={vi} style={{ textAlign: 'center', color: v === false ? 'var(--text-4)' : 'var(--text-1)', fontVariantNumeric: 'tabular-nums' }}>
                      {v === true ? '✓' : v === false ? '—' : v}
                    </span>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  </MobileShell>
);

// ═════════════════════════════════════════════════════════════
// MOBILE BILLING
// ═════════════════════════════════════════════════════════════
const MobileBilling = ({ state = 'active' }) => {
  const isPastDue = state === 'past-due';
  const isOverLimit = state === 'over-limit';
  const isFree = state === 'free';
  const isScale = state === 'scale';
  const isReadonly = state === 'readonly';
  const planKey = isFree ? 'free' : (isScale ? 'scale' : 'pro');
  const plan = planById(planKey);

  const rows = isOverLimit
    ? [['Active events', '3', 'Unlimited'], ['Largest event attendees', '684', '750'], ['Guestlists', '6', '10'], ['Order workflows', '3', '5'], ['Submitted orders', '34', '25', 'over'], ['Workspace users', '8', 'Unlimited']]
    : isScale
      ? [['Active events', '12', 'Unlimited'], ['Largest event attendees', '3,420', '5,000'], ['Guestlists', '18', 'Unlimited'], ['Order workflows', '14', '25'], ['Submitted orders', '2,850', '5,000'], ['Workspace users', '42', 'Unlimited']]
      : isFree
        ? [['Active events', '1', 1], ['Largest event attendees', '42', '50', 'warn'], ['Guestlists', '2', 2], ['Order workflows', '1', 1], ['Submitted orders', '18', '25'], ['Workspace users', '1', 1]]
        : [['Active events', '3', 'Unlimited'], ['Largest event attendees', '684', '750'], ['Guestlists', '6', '10'], ['Order workflows', '3', '5'], ['Submitted orders', '18', '25'], ['Workspace users', '8', 'Unlimited']];

  return (
    <MobileShell title="Billing & plan" meta="Attendoor HQ">
      {isReadonly && (
        <div className="banner info" style={{ marginBottom: 14, gridTemplateColumns: '24px 1fr', gap: 10, padding: '12px 14px' }}>
          <div className="ico" style={{ width: 24, height: 24 }}><svg width="13" height="13"><use href="#ic-lock"/></svg></div>
          <div>
            <div className="t" style={{ fontSize: 12.5 }}>Read-only billing</div>
            <p className="d" style={{ fontSize: 12 }}>Only a workspace owner can manage the subscription. You can still see usage and limits.</p>
          </div>
        </div>
      )}
      {isPastDue && (
        <div className="banner danger" style={{ marginBottom: 14, gridTemplateColumns: '24px 1fr', gap: 10, padding: '12px 14px' }}>
          <div className="ico" style={{ width: 24, height: 24 }}><svg width="13" height="13"><use href="#ic-warn"/></svg></div>
          <div>
            <div className="t" style={{ fontSize: 12.5 }}>Payment failed</div>
            <p className="d" style={{ fontSize: 12 }}>Your workspace is still operational, but billing needs attention.</p>
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <button className="btn primary sm">Update payment</button>
              <button className="btn sm">Billing portal</button>
            </div>
          </div>
        </div>
      )}
      {isOverLimit && (
        <div className="banner warn" style={{ marginBottom: 14, gridTemplateColumns: '24px 1fr', gap: 10, padding: '12px 14px' }}>
          <div className="ico" style={{ width: 24, height: 24 }}><svg width="13" height="13"><use href="#ic-warn"/></svg></div>
          <div>
            <div className="t" style={{ fontSize: 12.5 }}>Workspace is over plan limits</div>
            <p className="d" style={{ fontSize: 12 }}>Existing data stays available. New resources may be blocked until you upgrade or reduce usage.</p>
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <button className="btn primary sm">Upgrade to Scale</button>
            </div>
          </div>
        </div>
      )}

      {/* Current plan */}
      <div className="card" style={{ marginBottom: 14 }}>
        <div style={{ padding: '14px 16px 14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 17, fontWeight: 600 }}>{plan.name}</span>
            <StatusBadge status={isPastDue ? 'Past due' : isFree ? 'Free' : isOverLimit ? 'Over limit' : 'Active'} />
            {!isFree && <span className="chip">{isPastDue ? 'Monthly' : 'Yearly'}</span>}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, fontSize: 12, marginBottom: 14 }}>
            <div>
              <div style={{ color: 'var(--text-3)', fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 3, fontWeight: 600 }}>Price</div>
              <div style={{ fontWeight: 500 }} className="eur">{isFree ? '€0' : `€${isPastDue ? plan.mo : plan.yr} / mo`}</div>
            </div>
            <div>
              <div style={{ color: 'var(--text-3)', fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 3, fontWeight: 600 }}>{isFree ? 'Billing' : 'Renews'}</div>
              <div style={{ fontWeight: 500, color: isPastDue ? 'var(--danger)' : (isFree ? 'var(--text-2)' : 'var(--text-1)') }}>
                {isFree ? 'No card required' : isPastDue ? '3 May · retrying' : '14 Mar 2027'}
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn primary block" disabled={isReadonly}>{isFree ? 'Upgrade plan' : 'Manage billing'}</button>
            {!isFree && <button className="btn" disabled={isReadonly}>Change</button>}
          </div>
        </div>
      </div>

      {/* Usage */}
      <div style={{ display: 'flex', alignItems: 'baseline', padding: '0 2px 8px', marginTop: 6 }}>
        <span style={{ fontSize: 13, fontWeight: 600 }}>Usage this period</span>
        <div style={{ flex: 1 }}></div>
        <span style={{ fontSize: 11.5, color: 'var(--text-3)' }}>Since 14 Mar</span>
      </div>
      <div className="card" style={{ marginBottom: 14 }}>
        <div className="usage" style={{ padding: '0 16px' }}>
          {rows.map(([l, u, m, st], i) => (
            <UsageRow key={i} label={l} used={u} limit={m} state={st} />
          ))}
        </div>
      </div>

      {/* Limits */}
      <div style={{ display: 'flex', alignItems: 'baseline', padding: '0 2px 8px', marginTop: 6 }}>
        <span style={{ fontSize: 13, fontWeight: 600 }}>{plan.name} plan includes</span>
        <div style={{ flex: 1 }}></div>
        <span className="link" style={{ fontSize: 11.5 }}>Compare plans →</span>
      </div>
      <div className="card" style={{ marginBottom: 14 }}>
        <div style={{ padding: '6px 16px 14px' }}>
          <LimitsList plan={planKey} />
        </div>
      </div>

      {/* Stripe */}
      <div style={{ display: 'flex', alignItems: 'baseline', padding: '0 2px 8px', marginTop: 6 }}>
        <span style={{ fontSize: 13, fontWeight: 600 }}>Payment &amp; invoices</span>
      </div>
      <div className="card">
        <div style={{ padding: '14px 16px' }}>
          <p style={{ fontSize: 12.5, color: 'var(--text-2)', margin: '0 0 12px', lineHeight: 1.5 }}>
            Payment method, billing email and invoices are managed securely through the Stripe billing portal.
          </p>
          <button className="btn block" disabled={isFree || isReadonly}><svg width="12" height="12" style={{ marginRight: 4 }}><use href="#ic-ext"/></svg>Open billing portal</button>
        </div>
      </div>

      <p style={{ margin: '14px 2px 0', fontSize: 11, color: 'var(--text-3)' }}>
        Only workspace owners can change billing settings.
      </p>
    </MobileShell>
  );
};

const FrameMobileBillingActive = () => <MobileBilling state="active" />;
const FrameMobileBillingScale = () => <MobileBilling state="scale" />;
const FrameMobileBillingPastDue = () => <MobileBilling state="past-due" />;
const FrameMobileBillingOverLimit = () => <MobileBilling state="over-limit" />;
const FrameMobileBillingFree = () => <MobileBilling state="free" />;
const FrameMobileBillingReadonly = () => <MobileBilling state="readonly" />;

// ═════════════════════════════════════════════════════════════
// MOBILE CHANGE PLAN
// ═════════════════════════════════════════════════════════════
const MobileChangePlan = ({ currentPlan = 'pro', selected = 'scale', yearly = true, overLimitWarn = false }) => {
  const cur = planById(currentPlan);
  const sel = planById(selected);
  const isDowngrade = sel.rank < cur.rank;
  const isEnterprise = selected === 'enterprise';
  let ctaLabel = 'Continue to checkout';
  let helperText = "You'll be redirected to Stripe Checkout. Card and tax details stay with Stripe.";
  if (isEnterprise) {
    ctaLabel = 'Contact us';
    helperText = 'Enterprise is quoted individually. Replies usually within one business day.';
  } else if (isDowngrade) {
    ctaLabel = 'Schedule downgrade';
    helperText = "You'll review the change in the Stripe billing portal. The downgrade takes effect at the end of your billing period.";
  }
  return (
    <MobileShell title="Change plan" meta={`Currently on ${cur.name} · ${yearly ? 'yearly' : 'monthly'}`}>
      <p style={{ margin: '0 0 14px', fontSize: 12.5, color: 'var(--text-3)', lineHeight: 1.55 }}>
        Upgrades apply immediately. Downgrades take effect at the end of the current billing period.
      </p>
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 14 }}>
        <div className="seg" style={{ width: '100%' }}>
          <button style={{ flex: 1, justifyContent: 'center' }}>Monthly</button>
          <button className="on" style={{ flex: 1, justifyContent: 'center' }}>Yearly <span className="save">−20%</span></button>
        </div>
      </div>

      {overLimitWarn && (
        <div className="banner warn" style={{ marginBottom: 14, gridTemplateColumns: '24px 1fr', gap: 10, padding: '12px 14px' }}>
          <div className="ico" style={{ width: 24, height: 24 }}><svg width="13" height="13"><use href="#ic-warn"/></svg></div>
          <div>
            <div className="t" style={{ fontSize: 12.5 }}>Switching to Free will exceed its limits</div>
            <p className="d" style={{ fontSize: 12 }}>Existing data stays available. New attendees, events, order workflows or workspace users may be blocked until you reduce usage or upgrade again.</p>
          </div>
        </div>
      )}

      <div className="plan-pick">
        {PLANS.map(p => {
          const isCurrent = p.id === currentPlan;
          const isSel = !isCurrent && p.id === selected;
          return (
            <div key={p.id} className={`pp ${isSel ? 'on' : ''} ${isCurrent ? 'current' : ''}`} style={{ padding: '14px 14px' }}>
              <div className="rad"></div>
              <div style={{ minWidth: 0 }}>
                <div className="nm" style={{ flexWrap: 'wrap', gap: 6 }}>
                  {p.name}
                  {isCurrent && <span className="chip accent" style={{ fontSize: 10 }}>Current</span>}
                  {p.featured && !isCurrent && <span className="chip accent" style={{ fontSize: 10 }}>Popular</span>}
                  {overLimitWarn && p.id === 'free' && <span className="warn-tag">Over limits</span>}
                </div>
                <div className="meta" style={{ fontSize: 10.5 }}>
                  {p.attendees === 'Custom' ? 'Custom limits' : `${p.attendees} att · ${p.events === 'Unlimited' ? 'Unlim' : p.events} events · ${p.users === 'Unlimited' ? 'Unlim' : p.users} users`}
                </div>
              </div>
              <div className="pr">
                {p.id === 'enterprise' ? (
                  <><div className="num" style={{ fontSize: 13 }}>Custom</div><div className="per" style={{ fontSize: 10 }}>from €499</div></>
                ) : (
                  <><div className="num eur" style={{ fontSize: 15 }}>€{yearly ? p.yr : p.mo}</div><div className="per" style={{ fontSize: 10 }}>/ mo {yearly ? 'yearly' : 'monthly'}</div></>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="note" style={{ marginTop: 16 }}>
        <svg width="11" height="11"><use href="#ic-info"/></svg>
        <span>{helperText}</span>
      </div>

      <div className="bottom-cta">
        <button className="btn">Cancel</button>
        <button className="btn primary lg" style={{ flex: 1 }}>{ctaLabel}</button>
      </div>
    </MobileShell>
  );
};

const FrameMobileChangePlan = () => <MobileChangePlan currentPlan="pro" selected="scale" yearly />;
const FrameMobileChangePlanDowngrade = () => <MobileChangePlan currentPlan="pro" selected="free" yearly overLimitWarn />;

// ═════════════════════════════════════════════════════════════
// MOBILE SUCCESS
// ═════════════════════════════════════════════════════════════
const FrameMobileSuccess = () => (
  <MobileShell title="" hasBack={false}>
    <div style={{ padding: '24px 4px 0' }}>
      <div className="success-mark" style={{ margin: '24px auto 18px' }}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5L20 7"/></svg>
      </div>
      <h2 style={{ margin: '0 0 6px', textAlign: 'center', fontSize: 20, fontWeight: 600, letterSpacing: '-0.015em' }}>Your plan is active</h2>
      <p style={{ margin: '0 18px 22px', textAlign: 'center', color: 'var(--text-3)', fontSize: 13, lineHeight: 1.5 }}>
        Your workspace has been upgraded to <strong>Pro</strong>. A confirmation invoice has been emailed.
      </p>

      <div className="success-summary" style={{ margin: '0 4px 18px' }}>
        <div className="ln"><span className="k">Plan</span><span className="v">Pro</span></div>
        <div className="ln"><span className="k">Billing</span><span className="v">Yearly · €49/mo</span></div>
        <div className="ln"><span className="k">Period ends</span><span className="v">14 Mar 2027</span></div>
      </div>

      <div style={{ padding: '0 4px', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <button className="btn primary lg block">Continue to workspace</button>
        <button className="btn lg block">Go to billing settings</button>
      </div>

      <div style={{ marginTop: 18, fontSize: 11, color: 'var(--text-3)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
        <I n="stripe" w={11}/> Payment handled securely by Stripe
      </div>
    </div>
  </MobileShell>
);

// ═════════════════════════════════════════════════════════════
// COMPONENT INVENTORY
// ═════════════════════════════════════════════════════════════
const Block = ({ title, sub, children }) => (
  <div style={{ marginBottom: 28 }}>
    <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>{title}</div>
    {sub && <div style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 10, lineHeight: 1.5 }}>{sub}</div>}
    <div>{children}</div>
  </div>
);

const FrameComponentInventory = () => (
  <div className="att-root" style={{ overflow: 'auto' }}>
    <IconDefs />
    <div style={{ padding: '40px 40px 60px', maxWidth: 760, margin: '0 auto', overflow: 'auto', height: '100%' }}>
      <div style={{ marginBottom: 26 }}>
        <div style={{ fontSize: 11, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.04em', fontWeight: 600 }}>Billing — Spec</div>
        <h1 style={{ margin: '4px 0 6px', fontSize: 22, fontWeight: 600, letterSpacing: '-0.02em' }}>Component inventory</h1>
        <p style={{ margin: 0, fontSize: 13, color: 'var(--text-3)', lineHeight: 1.55, maxWidth: 540 }}>
          Reusable building blocks introduced or used by the Billing &amp; plan pages. All inherit existing Attendoor tokens — no new fonts, colors, or shadows.
        </p>
      </div>

      <Block title="Pricing card" sub="In-dashboard pricing grid · 3-up desktop, single-column mobile. Featured variant gets tinted border + soft glow + 'Most popular' tag. 'Current' chip on the user's active plan.">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          <PricingCard p={PLANS[1]} yearly current />
          <PricingCard p={PLANS[2]} yearly />
        </div>
      </Block>

      <Block title="Billing status card" sub="Current plan header — name, status chip, billing-interval chip, primary + secondary CTA, metadata grid.">
        <div className="card">
          <div style={{ padding: '20px 22px 14px', display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ fontSize: 20, fontWeight: 600 }}>Pro</div>
            <StatusBadge status="Active" />
            <span className="chip">Yearly</span>
            <div style={{ flex: 1 }}></div>
            <button className="btn">Change plan</button>
            <button className="btn primary">Manage billing</button>
          </div>
        </div>
      </Block>

      <Block title="Usage row & progress indicator" sub="Label + numeric used/limit + tinted bar. States: default indigo · near-limit amber · over-limit red. 'Unlimited' renders at low fill (visual baseline only).">
        <div className="card">
          <div className="usage">
            <UsageRow label="Active events" used={3} limit="Unlimited" />
            <UsageRow label="Largest event attendees" used={684} limit={750} />
            <UsageRow label="Submitted orders" used={34} limit={25} state="over" />
            <UsageRow label="Workspace users" used={8} limit="Unlimited" />
          </div>
        </div>
      </Block>

      <Block title="Status badges" sub="Color + text, never color alone.">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <StatusBadge status="Active" />
          <StatusBadge status="Trialing" />
          <StatusBadge status="Past due" />
          <StatusBadge status="Over limit" />
          <StatusBadge status="Canceled" />
          <StatusBadge status="Free" />
        </div>
      </Block>

      <Block title="Warning banners" sub="Three semantic tones: warn (amber), danger (red), info (indigo).">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="banner warn">
            <div className="ico"><svg width="14" height="14"><use href="#ic-warn"/></svg></div>
            <div><div className="t">Your workspace is over the limits</div><p className="d">Existing data remains available. Some new resources may be blocked.</p></div>
            <div className="ax"><button className="btn primary sm">Upgrade plan</button></div>
          </div>
          <div className="banner danger">
            <div className="ico"><svg width="14" height="14"><use href="#ic-warn"/></svg></div>
            <div><div className="t">Payment failed</div><p className="d">Workspace operational. Update payment method to continue.</p></div>
            <div className="ax"><button className="btn primary sm">Update card</button></div>
          </div>
          <div className="banner info">
            <div className="ico"><svg width="14" height="14"><use href="#ic-lock"/></svg></div>
            <div><div className="t">Read-only billing</div><p className="d">You can view billing, but only an owner can manage the subscription.</p></div>
          </div>
        </div>
      </Block>

      <Block title="Enterprise call-out" sub="A separate card below the main grid — visually distinct from a checkout plan, since this is a contact-sales path, not Stripe Checkout.">
        <EnterpriseCard />
      </Block>

      <Block title="Plan-pick radio (Change plan)" sub="'Current plan' stays dashed; selected gets the indigo focus ring; downgrade-over-limits surfaces an inline amber tag.">
        <div className="plan-pick">
          <div className="pp current"><div className="rad"></div><div><div className="nm">Pro <span className="chip accent" style={{fontSize:10.5}}>Current plan</span></div><div className="meta">750 attendees · ∞ events · ∞ workspace users</div></div><div className="pr"><div className="num eur">€49</div><div className="per">/ mo · yearly</div></div></div>
          <div className="pp on"><div className="rad"></div><div><div className="nm">Scale</div><div className="meta">5,000 attendees · ∞ events · ∞ workspace users</div></div><div className="pr"><div className="num eur">€149</div><div className="per">/ mo · yearly</div></div></div>
        </div>
      </Block>

      <Block title="Success panel" sub="Centered card after Stripe Checkout. Soft green check mark, summary list, two stacked CTAs.">
        <div style={{ background: 'var(--surface-2)', padding: 20, borderRadius: 12, border: '1px solid var(--border-1)' }}>
          <div className="success-card" style={{ margin: 0, padding: '24px 24px 18px' }}>
            <div className="success-mark"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5L20 7"/></svg></div>
            <h2 style={{ fontSize: 17 }}>Your plan is active</h2>
            <p className="sub" style={{ fontSize: 12.5 }}>Upgraded to Pro.</p>
            <div className="success-actions">
              <button className="btn primary block">Continue to workspace</button>
              <button className="btn block">Go to billing settings</button>
            </div>
          </div>
        </div>
      </Block>

      <Block title="Empty, loading & error states" sub="Inline footnote text for read-only viewers. Loading uses pulsing skeleton bars matching existing settings shimmer. Stripe portal error stays inline.">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <p style={{ fontSize: 12, color: 'var(--text-3)', margin: 0 }}>Only workspace owners can change billing settings.</p>
          <div className="card"><div style={{ padding: 18, display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="sk" style={{ width: 70, height: 22 }}></div>
            <div className="sk" style={{ width: 60, height: 18 }}></div>
            <div style={{ flex: 1 }}></div>
            <div className="sk" style={{ width: 90, height: 26 }}></div>
            <div className="sk" style={{ width: 110, height: 28 }}></div>
          </div></div>
          <div className="banner danger" style={{ gridTemplateColumns: '28px 1fr auto', padding: '12px 14px' }}>
            <div className="ico"><svg width="14" height="14"><use href="#ic-warn"/></svg></div>
            <div><div className="t" style={{ fontSize: 12.5 }}>We could not open the billing portal</div><p className="d" style={{ fontSize: 12 }}>Stripe returned an error. Try again in a moment.</p></div>
            <div className="ax"><button className="btn sm">Try again</button></div>
          </div>
        </div>
      </Block>

      <Block title="Tokens used (no new tokens introduced)">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 8, fontSize: 10.5, fontFamily: 'var(--font-mono)', color: 'var(--text-2)' }}>
          {[
            ['--accent', '#5E6AD2'], ['--ok', '#15824B'], ['--warn', '#B05E11'], ['--danger', '#C8362D'],
            ['--surface', '#FFF'], ['--surface-2', '#FAFAFB'], ['--border-1', '0.06'], ['--border-2', '0.09'],
            ['--text-1', '#18181B'], ['--text-2', '#5A5A60'], ['--text-3', '#8A8A90'], ['--text-4', '#B2B2B7'],
          ].map(([k, v], i) => (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
              <div style={{ width: '100%', height: 24, borderRadius: 4, background: `var(${k})`, border: '1px solid var(--border-2)', marginBottom: 4 }}></div>
              <div style={{ fontWeight: 500, color: 'var(--text-1)' }}>{k}</div>
              <div>{v}</div>
            </div>
          ))}
        </div>
      </Block>
    </div>
  </div>
);

Object.assign(window, {
  ChangePlanContent, FrameChangePlan, FrameChangePlanDowngrade, FrameChangePlanEnterprise, FrameChangePlanFreeUpgrade,
  SuccessPanel, FrameSuccessDesktop, FrameSuccessPending,
  MobilePricing, MobileBilling, MobileChangePlan,
  FrameMobileBillingActive, FrameMobileBillingScale, FrameMobileBillingPastDue, FrameMobileBillingOverLimit, FrameMobileBillingFree, FrameMobileBillingReadonly,
  FrameMobileChangePlan, FrameMobileChangePlanDowngrade, FrameMobileSuccess,
  FrameComponentInventory,
});
