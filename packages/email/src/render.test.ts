import { describe, expect, it } from "vitest";
import { previewData } from "./preview/preview-data";
import { registry, TEMPLATE_KEYS } from "./registry";
import { EmailRenderError, renderEmail } from "./render";
import type { EmailInput } from "./schemas";
import type { TemplateKey } from "./types";

describe("renderEmail", () => {
  it.each(TEMPLATE_KEYS)(
    "renders %s with preview data",
    async (templateKey) => {
      const input = {
        templateKey,
        ...(previewData[templateKey] as Record<string, unknown>),
      } as unknown as EmailInput;
      const rendered = await renderEmail(input);
      expect(rendered.subject.length).toBeGreaterThan(0);
      expect(rendered.html).toMatch(/<html/i);
      expect(rendered.text.length).toBeGreaterThan(0);
      expect(rendered.version).toBe(registry[templateKey].version);
      expect(rendered.bodyRetentionMs).toBe(
        registry[templateKey].bodyRetentionMs,
      );
      expect(rendered.criticality).toBe(registry[templateKey].criticality);
      expect(rendered.locale).toBe("en");
    },
  );

  it("renders with explicit locale", async () => {
    const rendered = await renderEmail({
      templateKey: "system.workspace_invitation.v1",
      ...previewData["system.workspace_invitation.v1"],
      locale: "en",
    });
    expect(rendered.locale).toBe("en");
  });

  it("throws INVALID_INPUT for unknown templateKey", async () => {
    let caught: unknown;
    try {
      await renderEmail({
        templateKey: "system.does_not_exist.v1",
        // biome-ignore lint/suspicious/noExplicitAny: testing wrong type
      } as any);
    } catch (err) {
      caught = err;
    }
    expect(caught).toBeInstanceOf(EmailRenderError);
    expect((caught as EmailRenderError).code).toBe("INVALID_INPUT");
  });

  it("throws INVALID_INPUT when payload fails schema", async () => {
    let caught: unknown;
    try {
      await renderEmail({
        templateKey: "system.workspace_invitation.v1",
        inviterName: "",
        inviterEmail: "not-an-email",
        workspaceName: "",
        roleName: "",
        inviteUrl: "not-a-url",
        expiresAt: new Date(),
      });
    } catch (err) {
      caught = err;
    }
    expect(caught).toBeInstanceOf(EmailRenderError);
    expect((caught as EmailRenderError).code).toBe("INVALID_INPUT");
  });
});

describe("registry exhaustiveness", () => {
  it("registers all MVP templates", () => {
    const sorted = ([...TEMPLATE_KEYS] as TemplateKey[]).sort();
    expect(sorted).toEqual(
      [
        "system.billing.payment_failed.v1",
        "system.billing.payment_succeeded.v1",
        "system.billing.subscription_canceled.v1",
        "system.billing.subscription_reactivated.v1",
        "system.billing.subscription_started.v1",
        "system.billing.trial_ending.v1",
        "system.email_change_confirmed.v1",
        "system.email_change_requested.v1",
        "system.email_verification.v1",
        "system.forgot_password.v1",
        "system.google_identity_linked.v1",
        "system.google_identity_unlinked.v1",
        "system.password_changed.v1",
        "system.workspace_deactivated.v1",
        "system.workspace_invitation.v1",
        "system.workspace_ready.v1",
      ].sort() as TemplateKey[],
    );
  });

  it("every entry has all required fields", () => {
    for (const key of TEMPLATE_KEYS) {
      const entry = registry[key];
      expect(entry.templateKey).toBe(key);
      expect(entry.version).toBeGreaterThan(0);
      expect(entry.buildSubject).toBeTypeOf("function");
      expect(entry.component).toBeTypeOf("function");
      expect(["critical", "best_effort"]).toContain(entry.criticality);
      expect(entry.bodyRetentionMs).toBeGreaterThan(0);
    }
  });
});

describe("template rendering safety", () => {
  for (const templateKey of TEMPLATE_KEYS) {
    describe(templateKey, () => {
      it("renders without disallowed email-unsafe constructs", async () => {
        const out = await renderEmail({
          ...(previewData[templateKey] as object),
          templateKey,
          locale: "en",
        } as unknown as EmailInput);

        expect(out.html).not.toMatch(/<script/i);
        expect(out.html).not.toMatch(/box-shadow/i);
        expect(out.html).not.toMatch(/display:\s*grid/i);
        expect(out.html).not.toMatch(/@font-face/i);
        expect(out.html).not.toMatch(/fonts\.googleapis\.com/i);

        expect(out.text.trim().length).toBeGreaterThan(0);
        expect(out.subject.trim().length).toBeGreaterThan(0);
      });

      it("includes the mobile @media rules block", async () => {
        const out = await renderEmail({
          ...(previewData[templateKey] as object),
          templateKey,
          locale: "en",
        } as unknown as EmailInput);
        expect(out.html).toMatch(
          /@media\s+only\s+screen\s+and\s+\(max-width:\s*480px\)/,
        );
        expect(out.html).toMatch(/\.eml-card/);
      });

      it("includes the footer brand + privacy link", async () => {
        const out = await renderEmail({
          ...(previewData[templateKey] as object),
          templateKey,
          locale: "en",
        } as unknown as EmailInput);
        expect(out.html).toContain("Runsheet");
        expect(out.html).toContain("runsheet.events/privacy");
      });
    });
  }
});

describe("footer preference links", () => {
  it("renders manage preferences without unsubscribe for mandatory emails", async () => {
    const out = await renderEmail(
      {
        ...previewData["system.password_changed.v1"],
        templateKey: "system.password_changed.v1",
        locale: "en",
      },
      {
        footerLinks: {
          managePreferencesUrl:
            "https://app.runsheet.events/workspaces?account=notifications",
        },
      },
    );

    expect(out.html).toContain("workspaces?account=notifications");
    expect(out.html).toContain("Manage email preferences");
    expect(out.html).not.toContain("/email/unsubscribe");
    expect(out.text).not.toContain("/email/unsubscribe");
  });

  it("renders unsubscribe for configurable emails with a user recipient", async () => {
    const out = await renderEmail(
      {
        ...previewData["system.workspace_deactivated.v1"],
        templateKey: "system.workspace_deactivated.v1",
        locale: "en",
      },
      {
        footerLinks: {
          managePreferencesUrl:
            "https://app.runsheet.events/workspaces?account=notifications",
          unsubscribeUrl:
            "https://api.runsheet.events/email/unsubscribe?token=test-token",
        },
      },
    );

    expect(out.html).toContain("/email/unsubscribe?token=test-token");
    expect(out.html).toContain("Unsubscribe");
    expect(out.text).toContain("/email/unsubscribe?token=test-token");
  });
});

describe("CTA + fallback URL presence", () => {
  it("forgot-password renders the reset URL twice (CTA + fallback)", async () => {
    const data = previewData["system.forgot_password.v1"];
    const out = await renderEmail({
      ...data,
      templateKey: "system.forgot_password.v1",
      locale: "en",
    });
    const matches =
      out.html.match(new RegExp(escapeRegExp(data.resetUrl), "g")) ?? [];
    expect(matches.length).toBeGreaterThanOrEqual(2);
    expect(out.text).toContain(data.resetUrl);
  });

  it("workspace-invitation renders the invite URL twice (CTA + fallback)", async () => {
    const data = previewData["system.workspace_invitation.v1"];
    const out = await renderEmail({
      ...data,
      templateKey: "system.workspace_invitation.v1",
      locale: "en",
    });
    const matches =
      out.html.match(new RegExp(escapeRegExp(data.inviteUrl), "g")) ?? [];
    expect(matches.length).toBeGreaterThanOrEqual(2);
    expect(out.text).toContain(data.inviteUrl);
  });

  it("email-verification renders the verify URL twice (CTA + fallback)", async () => {
    const data = previewData["system.email_verification.v1"];
    const out = await renderEmail({
      ...data,
      templateKey: "system.email_verification.v1",
      locale: "en",
    });
    const matches =
      out.html.match(new RegExp(escapeRegExp(data.verifyUrl), "g")) ?? [];
    expect(matches.length).toBeGreaterThanOrEqual(2);
  });

  it("password-changed renders both action URLs", async () => {
    const data = previewData["system.password_changed.v1"];
    const out = await renderEmail({
      ...data,
      templateKey: "system.password_changed.v1",
      locale: "en",
    });
    expect(out.html).toContain(data.secureAccountUrl);
    expect(out.html).toContain(data.reviewSessionsUrl);
  });

  it("billing payment failed links to authenticated billing settings", async () => {
    const data = previewData["system.billing.payment_failed.v1"];
    const out = await renderEmail({
      ...data,
      templateKey: "system.billing.payment_failed.v1",
      locale: "en",
    });

    expect(out.html).toContain(data.billingSettingsUrl);
    expect(out.text).toContain(data.billingSettingsUrl);
    expect(data.billingSettingsUrl).toContain("/settings/billing");
    expect(out.html).not.toContain("billing.stripe.com");
    expect(out.html).not.toContain("checkout.stripe.com");
  });
});

describe("billing email payload safety", () => {
  it.each([
    "system.billing.subscription_started.v1",
    "system.billing.payment_succeeded.v1",
    "system.billing.payment_failed.v1",
    "system.billing.subscription_canceled.v1",
    "system.billing.subscription_reactivated.v1",
    "system.billing.trial_ending.v1",
  ] as const)(
    "%s renders without Stripe identifiers or hosted URLs",
    async (templateKey) => {
      const out = await renderEmail({
        ...(previewData[templateKey] as object),
        templateKey,
        locale: "en",
      } as unknown as EmailInput);
      const rendered = `${out.subject}\n${out.html}\n${out.text}`;

      expect(rendered).not.toMatch(/\b(cs|cus|evt|in|sub)_[A-Za-z0-9_]+/);
      expect(rendered).not.toContain("billing.stripe.com");
      expect(rendered).not.toContain("checkout.stripe.com");
    },
  );
});

describe("design-token usage in rendered HTML", () => {
  it.each([...TEMPLATE_KEYS])(
    "%s uses the app-bg colour token",
    async (templateKey) => {
      const out = await renderEmail({
        ...(previewData[templateKey] as object),
        templateKey,
        locale: "en",
      } as unknown as EmailInput);
      expect(out.html.toLowerCase()).toContain("#f4f4f5");
    },
  );
});

const escapeRegExp = (str: string) =>
  str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
