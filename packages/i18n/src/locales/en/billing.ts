export const billing = {
  nav: {
    billingAndPlan: "Billing & plan",
    plansAndPricing: "Plans & pricing",
  },
  title: "Billing",
  subtitle: "Manage your plan, payment, and invoices.",
  settings: {
    title: "Billing & plan",
    subtitle: "Manage your plan, usage, and payment for {workspaceName}.",
  },
  currentPlan: {
    title: "Current plan",
    subtitle: "Plan, billing interval, and next renewal.",
  },
  paymentInvoices: {
    title: "Payment & invoices",
    subtitleFree: "Available after upgrading.",
    subtitlePaid: "Your billing history.",
    emptyTitle: "No billing customer yet",
    emptyBody:
      "Invoices and payment methods appear after upgrading to a paid plan. Free workspaces don't create a Stripe customer.",
    viewPlans: "View plans",
  },
  fields: {
    billedTo: "Billed to",
    paymentMethod: "Payment method",
    paymentRetry: "Payment retry",
  },
  paymentMethod: {
    none: "None",
    missing: "Missing",
    notRequired: "Not required",
    expires: "Expires {month}/{year}",
  },
  upgrade: {
    title: "Plans & pricing",
    tagline: "Start free. Upgrade when your event operations become serious.",
  },
  upgradePrompt: {
    title: "Upgrade needed",
    body: "This workspace has reached a plan limit. Existing work is preserved, but this action needs a higher plan or reduced usage.",
    usage: "{resource}: {current} of {limit}",
  },
  plansPricing: {
    title: "Plans & pricing",
    tagline: "Start free. Upgrade when your event operations become serious.",
    heroTitle: "Start free. Upgrade when your event operations become serious.",
    heroSubtitle:
      "Choose a plan based on event size, active events and team needs. Prices excl. VAT.",
    comparisonTitle: "Compare features",
    unlimitedNote: "Unlimited limits are subject to abuse-prevention policies.",
  },
  status: {
    free: "Free",
    trialing: "Trialing",
    active: "Active",
    pastDue: "Past due",
    canceled: "Canceled",
    canceling: "Canceling on {date}",
    unpaid: "Unpaid",
    incomplete: "Incomplete",
    overLimit: "Over limit",
    overLimitBadge: "Over limits",
  },
  actions: {
    upgradePlan: "Upgrade plan",
    changePlan: "Change plan",
    manageBilling: "Manage billing",
    openBillingPortal: "Open billing portal",
    updatePaymentMethod: "Update payment method",
    scheduleDowngrade: "Schedule downgrade",
    confirmUpgrade: "Confirm upgrade",
    confirmDowngrade: "Confirm downgrade",
    contactUs: "Contact us",
    continueToCheckout: "Continue to checkout",
    continueToWorkspace: "Continue to workspace",
    goToBillingSettings: "Go to billing settings",
    compareAllPlans: "Compare all plans",
    viewUsage: "View usage",
    tryAgain: "Try again",
    refresh: "Refresh",
    reactivateSubscription: "Reactivate subscription",
    cancelSubscription: "Cancel subscription",
    viewInvoice: "View invoice",
    downloadPdf: "Download PDF",
    loadMore: "Load more",
    upgradeToPro: "Upgrade to Pro",
    upgradeToScale: "Upgrade to Scale",
    upgradeToScaleFromOverLimit: "Upgrade to Scale",
  },
  card: {
    plan: "Plan",
    billingInterval: "Billing interval",
    interval: {
      monthly: "Monthly",
      yearly: "Yearly",
    },
    nextRenewal: "Next renewal",
    nextRetry: "Next retry",
    billedTo: "Billed to",
    paymentMethod: "Payment method",
    paymentMethodMissing: "Missing",
    paymentMethodSummary: "{brand} •••• {last4}",
    paymentMethodExpiry: "Expires {expMonth}/{expYear}",
    statusLabel: "Status",
    pendingChange: "Scheduled change to {plan} on {date}",
    canceling: "Your subscription cancels on {date}",
    cancelingHelp:
      "Your current plan, features, and limits remain available until the end of the billing period.",
    columns: {
      price: "Price",
      billing: "Billing",
    },
    free: {
      price: "€0 · forever",
      billing: "No billing",
      noCardRequired: "No card required",
      billedTo: "—",
      paymentMethod: "Not required",
    },
  },
  usage: {
    title: "Plan usage and limits",
    subtitle: "Based on workspace activity from {date} onward.",
    unlimited: "{count} used · Unlimited",
    nearLimit: "Near limit",
    limitReached: "Limit reached",
    rowFormat: "{count} of {limit}",
    overLimitRow: "{count} of {limit} — over limit",
  },
  limits: {
    activeEvents: "Active events",
    attendeesPerEvent: "Attendees per event",
    largestEventAttendees: "Largest event attendees",
    guestlistsPerEvent: "Guestlists per event",
    largestEventGuestlists: "Guestlists in largest event",
    partnerOrdersPerEvent: "Partner orders per event",
    largestEventPartnerOrders: "Partner orders in largest event",
    workspaceUsers: "Workspace users",
    unlimitedLabel: "Unlimited",
  },
  invoices: {
    title: "Recent invoices",
    empty: "No invoices yet",
    emptyHelper: "Invoices appear here after each billing cycle.",
    free: "Invoices and payment methods appear after upgrading to a paid plan.",
    loadFailed: "We couldn't load your invoices.",
    columns: {
      date: "Date",
      amount: "Amount",
      status: "Status",
      actions: "Actions",
    },
    status: {
      draft: "Draft",
      open: "Open",
      paid: "Paid",
      uncollectible: "Uncollectible",
      void: "Void",
    },
  },
  free: {
    paymentMethods: {
      note: "Invoices and payment methods appear after upgrading to a paid plan.",
    },
  },
  limitsReaching: {
    title: "A few Free limits are reached",
    body: "Existing data stays available. Upgrade to Pro for 5 active events, 10 workspace users, custom branding and 750 attendees per event.",
  },
  pastDue: {
    banner: {
      title: "Payment failed",
      body: "Your workspace remains available, but billing needs attention.",
    },
    nextRetry: "Next retry: {date}",
    nextRetryUnknown: "Stripe will retry the payment automatically.",
  },
  overLimit: {
    banner: {
      title: "Your workspace is over the limits of the current plan",
      body: "Existing data remains available. Some new resources may be blocked until you upgrade or reduce usage.",
    },
    row: {
      orders:
        "Existing partner orders stay accessible. New submissions for this event may be blocked.",
    },
  },
  portal: {
    error: {
      title: "We couldn't open the billing portal",
      body: "Try again.",
    },
  },
  readonly: {
    helper:
      "You can view billing, but only a workspace owner can manage the subscription.",
  },
  modal: {
    title: {
      upgrade: "Upgrade to {plan}",
      downgrade: "Downgrade to {plan}",
    },
    changePlan: {
      title: "Change plan",
      subtitle:
        "You're on {plan}{interval}. Upgrades apply immediately. Downgrades take effect at the end of the current billing period.",
      subtitleMobile: "Currently on {plan} · {interval}",
      subtitleMobileNoInterval: "Currently on {plan}",
      descriptionMobile:
        "Upgrades apply immediately. Downgrades take effect at the end of the current billing period.",
      vatNote: "All prices in EUR, excluding VAT.",
      planOptionsLabel: "Available plans",
      limitSummary:
        "Up to {attendees} attendees · {activeEvents} active events · {workspaceUsers} workspace users",
      limitSummaryMobile:
        "{attendees} att · {activeEvents} events · {workspaceUsers} users",
      enterpriseFooterLink: "Need custom limits? Contact us",
      checkoutNote:
        "You'll be redirected to Stripe Checkout. Card and tax details stay with Stripe — Runsheet never sees them directly.",
      planChangeNote:
        "This plan change uses your existing billing account. Stripe remains the source of truth for payment details.",
      downgradeNote:
        "You'll review the change in the Stripe billing portal. The downgrade takes effect at the end of your current billing period.",
    },
    downgrade: {
      warning: {
        title: "Switching to {plan} will exceed its limits",
        overLimit:
          "Existing data stays available, but new attendees, events, partner orders, or workspace users may be blocked until you reduce usage or upgrade again. The change applies at the end of your current billing period.",
        loading: "Checking current usage against this plan.",
        violation: "{resource}: {current} of {limit}",
      },
    },
  },
  success: {
    title: "Your plan is active",
    body: "Your workspace has been upgraded to {plan}.",
    confirmationEmail: "A confirmation invoice has been emailed to {email}.",
    detail: {
      plan: "Plan",
      billingInterval: "Billing interval",
      amountPaid: "Amount paid today",
      currentPeriodEnd: "Current period ends",
      workspace: "Workspace",
      pendingAmount: "Shown in Stripe receipt",
      pendingDate: "Pending",
    },
    mobile: {
      plan: "Plan",
      billing: "Billing",
      periodEnd: "Period ends",
    },
    stripeFooter: "Payment handled securely by Stripe",
    pending: {
      title: "Checkout confirmation pending",
      body: "We're confirming your subscription with Stripe. This usually takes a moment — your workspace stays operational throughout.",
      timeoutHelper:
        "Still waiting? Try refreshing. Your subscription will appear once Stripe confirms the payment.",
    },
    cancelledToast: "Checkout cancelled — no changes made.",
  },
  plans: {
    free: {
      name: "Free",
      tagline: "For a small test event.",
      freeForever: "Free forever · no card required",
      noCardRequiredShort: "no card required",
      billedAnnually: "Billed annually",
      billedMonthly: "Billed monthly",
      bullets: {
        activeEvent: "1 active event",
        attendees: "Up to 50 attendees per event",
        partnerOrders: "3 partner orders per event",
        branding: "Runsheet branding required",
        support: "Help center support",
      },
    },
    pro: {
      name: "Pro",
      tagline: "For active event teams.",
      billedAnnually: "Billed annually",
      billedMonthly: "Billed monthly",
      billedYearlyShort: "billed yearly",
      billedMonthlyShort: "billed monthly",
      mostPopular: "Most popular",
      bullets: {
        activeEvents: "5 active events",
        attendees: "Up to 750 attendees per event",
        partnerOrders: "25 partner orders per event",
        workspaceUsers: "10 workspace users",
        branding: "Custom event branding",
      },
    },
    scale: {
      name: "Scale",
      tagline: "For larger event teams.",
      billedAnnually: "Billed annually",
      billedMonthly: "Billed monthly",
      forLargerTeams: "For larger teams",
      bullets: {
        activeEvents: "Unlimited active events",
        attendees: "Up to 5,000 attendees per event",
        partnerOrders: "Unlimited partner orders",
        workspaceUsers: "Unlimited workspace users",
        support: "Priority support",
      },
    },
    enterprise: {
      name: "Enterprise",
      tagline: "Custom limits and support.",
      mobileTagline: "Custom limits and support for larger workspaces.",
      customPrice: "Custom",
      contactCopy: "Talk to sales about custom limits and billing support.",
      callout: {
        title: "Custom limits for larger workspaces",
        body: "For teams that need attendee, event, partner-order, or workspace-user limits beyond Scale. Contact us and we'll confirm the right setup before anything changes.",
        meta: "Custom · from €499/mo",
        reply: "Replies within one business day from our European team.",
        bullets: {
          everythingInScale: "Everything in Scale",
          attendeeLimits: "Custom attendee limits",
          activeEventLimits: "Custom active event limits",
          partnerOrderLimits: "Custom partner order limits",
          workspaceUserLimits: "Custom workspace user limits",
          quotedSetup: "Quoted and managed by our team",
        },
      },
    },
    metrics: {
      attendees: "attendees",
      event: "event",
      events: "events",
      user: "user",
      users: "users",
    },
    moreFeatures: "{count} more",
  },
  errors: {
    BILLING_NO_SUBSCRIPTION:
      "This workspace doesn't have an active subscription.",
    BILLING_INVALID_TARGET_PLAN:
      "The selected plan isn't available for self-service.",
    BILLING_STRIPE_UPDATE_FAILED:
      "We couldn't update your subscription. Please try again.",
    BILLING_SUBSCRIPTION_ALREADY_EXISTS:
      "A paid subscription is already in place. Use Change plan instead of starting a new checkout.",
    BILLING_NO_CUSTOMER:
      "Subscribe to a paid plan before opening the billing portal.",
    BILLING_STRIPE_CHECKOUT_FAILED:
      "Checkout couldn't be started. Please try again.",
    BILLING_STRIPE_PORTAL_FAILED:
      "The billing portal couldn't be opened. Please try again.",
    INVALID_INPUT: "Some of the inputs are invalid. Please check and retry.",
    UNKNOWN: "Something went wrong. Please try again.",
  },
  interval: {
    monthly: "Monthly",
    yearly: "Yearly",
    perMonth: "/ mo",
    perMonthCompact: "/mo",
    save: "Save with yearly",
    saveBadge: "Save {percent}%",
    saveBadgeCompact: "−{percent}%",
    saveYearly: "Save with yearly",
  },
  toast: {
    planChanged: "Your plan has been updated.",
    cancelScheduled: "Your downgrade has been scheduled.",
    reactivated: "Your subscription has been reactivated.",
  },
  currentPlanBadge: "Current plan",
  loadFailed: {
    title: "We couldn't load your billing information.",
    body: "Refresh the page or try again in a moment.",
  },
  comparison: {
    planDetail: "Plan detail",
    sections: {
      limits: "Limits",
      branding: "Branding",
      support: "Support",
    },
    rowCount: "{count} rows",
    rowCountOne: "{count} row",
    rows: {
      attendeeBranding: "Runsheet branding on attendee pages",
      customEventBranding: "Custom event branding",
      supportLevel: "Support level",
    },
    values: {
      one: "1",
      two: "2",
      three: "3",
      five: "5",
      ten: "10",
      twentyFive: "25",
      fifty: "50",
      sevenHundredFifty: "750",
      fiveThousand: "5,000",
      included: "Included",
      notIncluded: "Not included",
      required: "Required",
      removable: "Removable",
      helpCenter: "Help center",
      standardSupport: "Standard support",
      prioritySupport: "Priority support",
      quotedSupport: "Quoted support",
      custom: "Custom",
    },
  },
} as const;
