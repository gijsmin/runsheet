import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { billingMutationResolvers, billingQueryResolvers } from "./resolvers";

describe("billing MVP no-scope boundaries", () => {
  it("exposes the invoice list API slice", () => {
    expect(Object.keys(billingQueryResolvers)).toContain(
      "workspaceBillingInvoices",
    );
  });

  it("does not add Stripe.js or a public pricing page", () => {
    const dashboardPackage = JSON.parse(
      readFileSync(resolve(repoRoot, "apps/dashboard/package.json"), "utf8"),
    ) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };

    expect(dashboardPackage.dependencies).not.toHaveProperty(
      "@stripe/stripe-js",
    );
    expect(dashboardPackage.dependencies).not.toHaveProperty("stripe-js");
    expect(
      existsSync(resolve(repoRoot, "apps/dashboard/src/routes/pricing.tsx")),
    ).toBe(false);
    expect(
      existsSync(
        resolve(repoRoot, "apps/dashboard/src/routes/pricing/index.tsx"),
      ),
    ).toBe(false);
  });

  it("does not expose 0022 enforcement hooks in billing resolvers", () => {
    const resolverNames = [
      ...Object.keys(billingQueryResolvers),
      ...Object.keys(billingMutationResolvers),
    ].join(" ");

    expect(resolverNames).not.toMatch(/entitlement|enforcement|limit/i);
  });
});

const repoRoot = resolve(process.cwd(), "../..");
