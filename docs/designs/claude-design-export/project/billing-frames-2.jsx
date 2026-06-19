// Billing frames part 2 — change plan, success, mobile, component inventory.

// ═════════════════════════════════════════════════════════════
// CHANGE PLAN — modal over billing page
// ═════════════════════════════════════════════════════════════
const ChangePlanModalContent = ({ selected = 'business', yearly = true, downgradeWarn = false }) => {
  const current = 'pro';
  return (
    <>
      <div className="modal-head">
        <div style={{ flex: 1 }}>
          <h2>Change plan</h2>
          <p className="sub">You're on <strong>Pro</strong>, yearly. Pick a new plan or billing interval — changes prorate immediately.</p>
        </div>
        <button className="icon-btn"><svg width="14" height="14"><use href="#ic-close"/></svg></button>
      </div>
      <div className="modal-body">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
          <span style={{ fontSize: 12.5, color: 'var(--text-3)' }}>All prices in EUR, excluding VAT.</span>
          <BillingToggle yearly={yearly} />
        </div>

        {downgradeWarn && (
          <div className="banner warn" style={{ marginBottom: 16 }}>
            <div className="ico"><svg width="16" height="16"><use href="#ic-warn"/></svg></div>
            <div>
              <div className="t">Switching to Essential will exceed its limits</div>
              <p className="d">Your largest event has <strong>1,842 attendees</strong> and you have <strong>4 active events</strong>, both over Essential's limits. Existing data stays available, but new attendees, events and admin users may be blocked until you reduce usage.</p>
            </div>
          </div>
        )}

        <div className="plan-pick">
          {PLANS.map(p => {
            const isCurrent = p.id === current;
            const isSel = !isCurrent && p.id === selected;
            const price = p.id === 'enterprise' ? 'Custom' : `€${yearly ? p.yr : p.mo}`;
            return (
              <div key={p.id} className={`pp ${isSel ? 'on' : ''} ${isCurrent ? 'current' : ''}`}>
                <div className="rad"></div>
                <div>
                  <div className="nm">
                    {p.name}
                    {isCurrent && <span className="chip accent" style={{ fontSize: 10.5 }}>Current plan</span>}
                    {p.featured && !isCurrent && <span className="chip accent" style={{ fontSize: 10.5 }}>Most popular</span>}
                    {downgradeWarn && p.id === 'essential' && <span className="warn-tag">Over limits</span>}
                  </div>
                  <div className="meta">
                    {p.attendees === 'Custom' ? 'Custom limits' : `Up to ${p.attendees} attendees · ${p.events === 'Unlimited' ? '∞' : p.events} active events · ${p.admins === 'Custom' ? 'Custom' : p.admins} admin users`}
                  </div>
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
          <div className="note" style={{ flex: 1 }}>
            <svg width="11" height="11"><use href="#ic-info"/></svg>
            <span>You'll be redirected to Stripe Checkout. Your card and tax details stay with Stripe — Attendoor never sees them directly.</span>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn">Cancel</button>
            {selected === 'enterprise' ? (
              <button className="btn primary lg">Contact us</button>
            ) : (
              <button className="btn primary lg">Continue to checkout <svg width="12" height="12"><use href="#ic-arrow"/></svg></button>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

const FrameChangePlan = () => (
  <AppShell crumbs={['Attendoor HQ', 'Settings', 'Billing']}>
    <div style={{ position: 'relative', height: '100%' }}>
      <BillingPage state="active" />
      <div className="stage-modal">
        <div className="modal-card" style={{ maxWidth: 760 }}>
          <ChangePlanModalContent selected="business" yearly={true} />
        </div>
      </div>
    </div>
  </AppShell>
);

const FrameChangePlanDowngrade = () => (
  <AppShell crumbs={['Attendoor HQ', 'Settings', 'Billing']}>
    <div style={{ position: 'relative', height: '100%' }}>
      <BillingPage state="active" />
      <div className="stage-modal">
        <div className="modal-card" style={{ maxWidth: 760 }}>
          <ChangePlanModalContent selected="essential" yearly={true} downgradeWarn />
        </div>
      </div>
    </div>
  </AppShell>
);

// ═════════════════════════════════════════════════════════════
// SUCCESS STATE — Desktop (after Stripe Checkout)
// ═════════════════════════════════════════════════════════════
const FrameSuccessDesktop = () => (
  <div className="att-root" style={{ background: 'var(--surface-2)' }}>
    <IconDefs/>
    <div style={{ height: 56, flex: '0 0 56px', borderBottom: '1px solid var(--border-1)', background: 'var(--bg)', display: 'flex', alignItems: 'center', padding: '0 32px', gap: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
        <div style={{ width: 24, height: 24, borderRadius: 6, background: '#18181B', color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 600, fontSize: 12 }}>A</div>
        <div style={{ fontSize: 14, fontWeight: 600 }}>Attendoor</div>
      </div>
      <div style={{ flex: 1 }}></div>
      <div style={{ fontSize: 12.5, color: 'var(--text-3)', display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ width: 22, height: 22, borderRadius: '50%', background: '#F4D9B0', color: '#8A5A12', display: 'grid', placeItems: 'center', fontSize: 10, fontWeight: 600 }}>EM</span>
        Ellen · Attendoor HQ
      </div>
    </div>
    <div className="success-shell">
      <div className="success-card">
        <div className="success-mark">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5L20 7"/></svg>
        </div>
        <h2>Your plan is active</h2>
        <p className="sub">Your workspace has been upgraded to <strong>Pro</strong>. A confirmation invoice has been emailed to <strong>billing@attendoor.com</strong>.</p>

        <div className="success-summary">
          <div className="ln"><span className="k">Plan</span><span className="v">Pro</span></div>
          <div className="ln"><span className="k">Billing interval</span><span className="v">Yearly · €99/mo, billed €1,188 today</span></div>
          <div className="ln"><span className="k">Current period ends</span><span className="v">14 March 2027</span></div>
          <div className="ln"><span className="k">Workspace</span><span className="v">Attendoor HQ</span></div>
        </div>

        <div className="success-actions">
          <button className="btn primary lg block">Continue to workspace <svg width="12" height="12"><use href="#ic-arrow"/></svg></button>
          <button className="btn lg block">Go to billing settings</button>
        </div>

        <div style={{ marginTop: 18, fontSize: 11.5, color: 'var(--text-3)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
          <I n="stripe" w={11}/> Payment handled securely by Stripe
        </div>
      </div>
    </div>
  </div>
);

// ═════════════════════════════════════════════════════════════
// MOBILE — Pricing page
// ═════════════════════════════════════════════════════════════
const MobilePricing = () => (
  <MobileShell title="Pricing" meta="Plans & limits">
    <div style={{ marginBottom: 14 }}>
      <h1 style={{ margin: '0 0 8px', fontSize: 22, fontWeight: 600, letterSpacing: '-0.02em', lineHeight: 1.2 }}>
        Start free. Upgrade when your event operations become serious.
      </h1>
      <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-3)', lineHeight: 1.55 }}>
        Choose a plan based on event size, active events, and team needs. Prices excl. VAT.
      </p>
    </div>

    <div style={{ position: 'sticky', top: 0, zIndex: 5, background: 'var(--bg)', padding: '10px 0 12px', marginBottom: 4, display: 'flex', justifyContent: 'center' }}>
      <div className="seg" style={{ width: '100%' }}>
        <button style={{ flex: 1, justifyContent: 'center' }}>Monthly</button>
        <button className="on" style={{ flex: 1, justifyContent: 'center' }}>Yearly <span className="save">−20%</span></button>
      </div>
    </div>

    {PLANS.map(p => (
      <div key={p.id} className={`m-plan ${p.featured ? 'featured' : ''}`}>
        <div className="head">
          <div className="nm">{p.name}</div>
          {p.featured && <span className="pop">Most popular</span>}
        </div>
        <div className="bf">{p.bf}</div>
        <div className="price-row">
          {typeof p.yr === 'number' && <span className="cur">€</span>}
          <span className="num eur">{p.yr}</span>
          {typeof p.yr === 'number' && <span className="per">/ mo</span>}
          <span className="bill-meta">{typeof p.yr === 'number' ? '· billed yearly' : '· ' + p.priceNote}</span>
        </div>
        <div className="stats">
          <div className="stat"><span className="num eur">{p.attendees}</span> attendees</div>
          <div className="stat"><span className="num eur">{p.events}</span> active events</div>
          <div className="stat"><span className="num eur">{p.admins}</span> admins</div>
        </div>
        <ul className="feats">
          {p.feats.slice(0, 5).map((f, i) => <li key={i}><Tick/>{f}</li>)}
          {p.feats.length > 5 && <li style={{ color: 'var(--text-3)' }}>+{p.feats.length - 5} more</li>}
        </ul>
        <div className="cta">
          <button className={`btn ${p.ctaStyle || ''} block lg`}>{p.cta}</button>
        </div>
      </div>
    ))}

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
                <div key={ri} style={{ display: 'grid', gridTemplateColumns: '1fr repeat(5, 1fr)', columnGap: 6, padding: '6px 0', fontSize: 11, alignItems: 'center' }}>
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

    <div style={{ marginTop: 18, padding: 16, background: 'var(--surface)', border: '1px solid var(--border-2)', borderRadius: 12 }}>
      <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Need more than Business?</div>
      <div style={{ fontSize: 12, color: 'var(--text-3)', lineHeight: 1.5, marginBottom: 12 }}>
        Enterprise plans include SSO, custom contracts, RFID & badge hardware, and dedicated onboarding.
      </div>
      <button className="btn block">Talk to sales</button>
    </div>
  </MobileShell>
);

// ═════════════════════════════════════════════════════════════
// MOBILE — Billing settings (parametrized)
// ═════════════════════════════════════════════════════════════
const MobileBilling = ({ state = 'active' }) => {
  const isPastDue = state === 'past-due';
  const isOverLimit = state === 'over-limit';
  const isFree = state === 'free';

  const usage = isOverLimit
    ? [['Active events', '4', '∞'], ['Largest event attendees', '384', '300', 'over'], ['Guestlists', '12', '∞'], ['Order workflows', '9', '25'], ['Submitted orders', '228', '250', 'warn'], ['Admin users', '4', '3', 'over']]
    : isFree
      ? [['Active events', '1', '1', 'warn'], ['Largest event attendees', '42', '50', 'warn'], ['Guestlists', '2', '2', 'warn'], ['Order workflows', '1', '2'], ['Submitted orders', '18', '25'], ['Admin users', '1', '1', 'warn']]
      : [['Active events', '4', '∞'], ['Largest event attendees', '1,842', '2,500'], ['Guestlists', '12', '∞'], ['Order workflows', '9', '25'], ['Submitted orders', '228', '250', 'warn'], ['Admin users', '7', '10']];

  return (
    <MobileShell title="Billing & plan" meta="Attendoor HQ">
      {/* Banner */}
      {isPastDue && (
        <div className="banner danger" style={{ marginBottom: 14, gridTemplateColumns: '24px 1fr', gap: 10, padding: '12px 14px' }}>
          <div className="ico" style={{ width: 24, height: 24 }}><svg width="13" height="13"><use href="#ic-warn"/></svg></div>
          <div>
            <div className="t" style={{ fontSize: 12.5 }}>Payment failed</div>
            <p className="d" style={{ fontSize: 12 }}>Your workspace is still operational, but billing needs attention.</p>
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <button className="btn primary sm">Update payment method</button>
              <button className="btn sm">Open billing portal</button>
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
              <button className="btn primary sm">Upgrade plan</button>
            </div>
          </div>
        </div>
      )}

      {/* Current plan */}
      <div className="card" style={{ marginBottom: 14 }}>
        <div style={{ padding: '14px 16px 12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <span style={{ fontSize: 16, fontWeight: 600 }}>{isFree ? 'Free' : 'Pro'}</span>
            <StatusBadge status={isPastDue ? 'Past due' : isFree ? 'Free' : isOverLimit ? 'Over limit' : 'Active'} />
            {!isFree && <span className="chip">{isPastDue ? 'Monthly' : 'Yearly'}</span>}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, fontSize: 12, marginBottom: 14 }}>
            <div>
              <div style={{ color: 'var(--text-3)', fontSize: 10.5, textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 3 }}>Price</div>
              <div style={{ fontWeight: 500 }} className="eur">{isFree ? '€0' : '€99 / mo'}</div>
            </div>
            <div>
              <div style={{ color: 'var(--text-3)', fontSize: 10.5, textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 3 }}>Renews</div>
              <div style={{ fontWeight: 500, color: isPastDue ? 'var(--danger)' : 'var(--text-1)' }}>{isFree ? '—' : isPastDue ? '3 May · retrying' : '14 Mar 2027'}</div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn primary block">{isFree ? 'Upgrade plan' : 'Manage billing'}</button>
            {!isFree && <button className="btn">Change plan</button>}
          </div>
        </div>
      </div>

      {/* Usage */}
      <div style={{ display: 'flex', alignItems: 'baseline', padding: '0 2px 8px', marginTop: 8 }}>
        <span style={{ fontSize: 13, fontWeight: 600 }}>Usage this period</span>
        <div style={{ flex: 1 }}></div>
        <span style={{ fontSize: 11.5, color: 'var(--text-3)' }}>Since 14 Mar</span>
      </div>
      <div className="card" style={{ marginBottom: 14 }}>
        <div className="usage" style={{ padding: '0 16px' }}>
          {usage.map(([l, u, lim, st], i) => (
            <UsageRow key={i} label={l} used={u} limit={lim} state={st} />
          ))}
        </div>
      </div>

      {/* Limits */}
      <div style={{ display: 'flex', alignItems: 'baseline', padding: '0 2px 8px', marginTop: 8 }}>
        <span style={{ fontSize: 13, fontWeight: 600 }}>{isFree ? 'Free' : 'Pro'} plan includes</span>
        <div style={{ flex: 1 }}></div>
        <span className="link" style={{ fontSize: 11.5 }}>Compare plans →</span>
      </div>
      <div className="card" style={{ marginBottom: 14 }}>
        <div className="limits" style={{ padding: '4px 16px 12px' }}>
          <LimitsList plan={isFree ? 'free' : 'pro'} />
        </div>
      </div>

      {/* Stripe */}
      <div style={{ display: 'flex', alignItems: 'baseline', padding: '0 2px 8px', marginTop: 8 }}>
        <span style={{ fontSize: 13, fontWeight: 600 }}>Payment &amp; invoices</span>
      </div>
      <div className="card">
        <div style={{ padding: '14px 16px' }}>
          <p style={{ fontSize: 12.5, color: 'var(--text-2)', margin: '0 0 12px', lineHeight: 1.5 }}>
            Payment method, billing email and invoices are managed securely through the Stripe billing portal.
          </p>
          <button className="btn block" disabled={isFree}><svg width="12" height="12" style={{ marginRight: 4 }}><use href="#ic-ext"/></svg>Open billing portal</button>
        </div>
      </div>

      <p style={{ margin: '14px 2px 0', fontSize: 11, color: 'var(--text-3)' }}>
        Only workspace owners can change billing settings.
      </p>
    </MobileShell>
  );
};

const FrameMobileBillingActive = () => <MobileBilling state="active" />;
const FrameMobileBillingPastDue = () => <MobileBilling state="past-due" />;
const FrameMobileBillingOverLimit = () => <MobileBilling state="over-limit" />;
const FrameMobileBillingFree = () => <MobileBilling state="free" />;

// MOBILE — Change plan
const FrameMobileChangePlan = () => (
  <MobileShell title="Change plan" meta="Currently on Pro · yearly">
    <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
      <div className="seg" style={{ width: '100%' }}>
        <button style={{ flex: 1, justifyContent: 'center' }}>Monthly</button>
        <button className="on" style={{ flex: 1, justifyContent: 'center' }}>Yearly <span className="save">−20%</span></button>
      </div>
    </div>

    <div className="plan-pick">
      {PLANS.map(p => {
        const isCurrent = p.id === 'pro';
        const isSel = p.id === 'business';
        return (
          <div key={p.id} className={`pp ${isSel ? 'on' : ''} ${isCurrent ? 'current' : ''}`} style={{ padding: '14px 14px' }}>
            <div className="rad"></div>
            <div>
              <div className="nm" style={{ flexWrap: 'wrap' }}>
                {p.name}
                {isCurrent && <span className="chip accent" style={{ fontSize: 10 }}>Current</span>}
                {p.featured && !isCurrent && <span className="chip accent" style={{ fontSize: 10 }}>Popular</span>}
              </div>
              <div className="meta" style={{ fontSize: 11 }}>
                {p.attendees === 'Custom' ? 'Custom' : `${p.attendees} att · ${p.events === 'Unlimited' ? '∞' : p.events} events · ${p.admins === 'Custom' ? 'Custom' : p.admins} admins`}
              </div>
            </div>
            <div className="pr">
              {p.id === 'enterprise' ? (
                <><div className="num" style={{ fontSize: 13 }}>Custom</div><div className="per" style={{ fontSize: 10 }}>from €499</div></>
              ) : (
                <><div className="num eur" style={{ fontSize: 15 }}>€{p.yr}</div><div className="per" style={{ fontSize: 10 }}>/ mo yearly</div></>
              )}
            </div>
          </div>
        );
      })}
    </div>

    <div className="note" style={{ marginTop: 16 }}>
      <svg width="11" height="11"><use href="#ic-info"/></svg>
      <span>You'll be redirected to Stripe Checkout. Your card and tax details stay with Stripe.</span>
    </div>

    <div className="bottom-cta">
      <button className="btn">Cancel</button>
      <button className="btn primary lg" style={{ flex: 1 }}>Continue to checkout</button>
    </div>
  </MobileShell>
);

// MOBILE — Success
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
        <div className="ln"><span className="k">Billing</span><span className="v">Yearly · €99/mo</span></div>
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
    <div style={{ padding: '40px 40px 60px', maxWidth: 720, margin: '0 auto', overflow: 'auto', height: '100%' }}>
      <div style={{ marginBottom: 26 }}>
        <div style={{ fontSize: 11, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.04em', fontWeight: 600 }}>Billing — Spec</div>
        <h1 style={{ margin: '4px 0 6px', fontSize: 22, fontWeight: 600, letterSpacing: '-0.02em' }}>Component inventory</h1>
        <p style={{ margin: 0, fontSize: 13, color: 'var(--text-3)', lineHeight: 1.55, maxWidth: 540 }}>
          Reusable building blocks introduced or used by the Billing &amp; plan pages. All inherit existing Attendoor tokens — no new fonts, colors, or shadows.
        </p>
      </div>

      <Block title="Pricing card" sub="Public pricing grid · 5-column desktop, single-column mobile. Featured variant adds tinted border + soft glow + 'Most popular' tag.">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <PricingCard p={PLANS[1]} yearly={true} />
          <PricingCard p={PLANS[2]} yearly={true} />
        </div>
      </Block>

      <Block title="Billing status card" sub="Current plan header — name, status chip, billing interval chip, primary + secondary CTA, metadata grid.">
        <div className="card">
          <div style={{ padding: '18px 22px 14px', display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ fontSize: 18, fontWeight: 600 }}>Pro</div>
            <StatusBadge status="Active" />
            <span className="chip">Yearly</span>
            <div style={{ flex: 1 }}></div>
            <button className="btn">Change plan</button>
            <button className="btn primary">Manage billing</button>
          </div>
        </div>
      </Block>

      <Block title="Usage row & progress indicator" sub="Label + numeric used/limit + tinted bar. States: default (indigo), near limit (amber pill), over limit (red pill, full red bar). 'Unlimited' renders bar at low fill.">
        <div className="card">
          <div className="usage">
            <UsageRow label="Active events" used={4} limit="Unlimited" />
            <UsageRow label="Largest event attendees" used={1842} limit={2500} />
            <UsageRow label="Submitted orders" used={228} limit={250} state="warn" />
            <UsageRow label="Admin users" used={4} limit={3} state="over" />
          </div>
        </div>
      </Block>

      <Block title="Status badges" sub="Don't rely on color alone — every badge includes a text label.">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <StatusBadge status="Active" />
          <StatusBadge status="Trialing" />
          <StatusBadge status="Past due" />
          <StatusBadge status="Over limit" />
          <StatusBadge status="Canceled" />
          <StatusBadge status="Free" />
        </div>
      </Block>

      <Block title="Warning banners" sub="Three semantic tones: warn (amber), danger (red), info (indigo). Title + body + inline actions on the right.">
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

      <Block title="Plan comparison table" sub="Grouped rows (Event capacity, Team, Guestlists, Branding, Analytics, Integrations, Support). Tick / em-dash / inline text values. Featured column tinted.">
        <div style={{ fontSize: 11.5, color: 'var(--text-3)' }}>See the full table on the Pricing page artboard.</div>
      </Block>

      <Block title="Change plan card (radio)" sub="Single-select plan picker used inside the Change-plan modal. 'Current plan' stays dashed; selected gets indigo focus ring; downgrade warning surfaces an inline amber tag.">
        <div className="plan-pick">
          <div className="pp current"><div className="rad"></div><div><div className="nm">Pro <span className="chip accent" style={{fontSize:10.5}}>Current plan</span></div><div className="meta">2,500 attendees · ∞ events · 10 admins</div></div><div className="pr"><div className="num eur">€99</div><div className="per">/ mo · yearly</div></div></div>
          <div className="pp on"><div className="rad"></div><div><div className="nm">Business</div><div className="meta">10,000 attendees · ∞ events · 25 admins</div></div><div className="pr"><div className="num eur">€249</div><div className="per">/ mo · yearly</div></div></div>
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

      <Block title="Billing permission notice & empty states" sub="Inline footnote text for read-only viewers. Loading uses pulsing skeleton bars matching existing settings shimmer.">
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
  ChangePlanModalContent, FrameChangePlan, FrameChangePlanDowngrade,
  FrameSuccessDesktop,
  MobileBilling, FrameMobileBillingActive, FrameMobileBillingPastDue, FrameMobileBillingOverLimit, FrameMobileBillingFree,
  MobilePricing, FrameMobileChangePlan, FrameMobileSuccess,
  FrameComponentInventory,
});
