# Validation Dashboard Refactor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Add durable validation for source-boundary rules, then split the partner drawer into focused dashboard files without changing product behavior.

**Architecture:** The validation pass adds a plain Node script under `scripts/` and wires it into the root fast gate. The dashboard refactor keeps `PartnerDrawerFrame` as the public component while moving header, details, contacts, activity, editor panes, shared types, and pure display helpers into sibling files.

**Tech Stack:** pnpm 11, TypeScript, React, TanStack Router, gql.tada, Vitest, Biome.

---

### Task 1: Source Boundary Guardrail

**Files:**
- Create: `scripts/check-source-boundaries.mjs`
- Modify: `package.json`
- Modify: `apps/dashboard/src/modules/invite/api/use-invitation-by-token.ts`
- Modify: `apps/dashboard/src/modules/invite/components/invitation-details-card.tsx`

- [x] **Step 1: Add the boundary checker**

Create `scripts/check-source-boundaries.mjs` as a dependency-free Node script. It must scan source files while excluding tests, stories, generated output, migrations, and build artifacts. It should fail when:

- Dashboard component files import `@/graphql/*`, `@/lib/graphql`, or `@/lib/urql-client` directly.
- API source files call `repos.activityLog.insert` anywhere except `apps/api/src/core/activity/record.ts`.
- API runtime source files call `.getDb()` outside approved runtime/script/test boundaries.

- [x] **Step 2: Run the new check while the known violation still exists**

Run: `node scripts/check-source-boundaries.mjs`

Expected: fail with `apps/dashboard/src/modules/invite/components/invitation-details-card.tsx` importing raw GraphQL types.

- [x] **Step 3: Fix the invite component boundary**

Export `InvitationPreviewRecord` from `apps/dashboard/src/modules/invite/api/use-invitation-by-token.ts`, then import that type from the component. The component should no longer import `@/graphql/*` or `@/lib/graphql` directly.

- [x] **Step 4: Wire the checker into repo scripts**

Add root script `check:source-boundaries` and run it from `verify:fast` before Turbo's typecheck/lint gate.

- [x] **Step 5: Verify the guardrail**

Run: `pnpm check:source-boundaries`

Expected: pass.

### Task 2: Partner Drawer Display Helpers

**Files:**
- Create: `apps/dashboard/src/modules/partners/lib/partner-drawer-display.test.ts`
- Create: `apps/dashboard/src/modules/partners/lib/partner-drawer-display.ts`

- [x] **Step 1: Write failing helper tests**

Add Vitest coverage for website display formatting, contact initials, last-updated label translation, and partner activity actor option construction.

- [x] **Step 2: Run tests to verify red**

Run: `pnpm --filter @runsheet/dashboard test -- src/modules/partners/lib/partner-drawer-display.test.ts`

Expected: fail because `partner-drawer-display.ts` does not exist yet.

- [x] **Step 3: Implement helper module**

Move the current pure logic from `partner-drawer.tsx` into `partner-drawer-display.ts` with exported helpers:

- `formatPartnerWebsiteDisplay`
- `getPartnerContactInitials`
- `formatPartnerLastUpdated`
- `optionalPartnerFieldLabel`
- `buildPartnerActivityActorOptions`

- [x] **Step 4: Run tests to verify green**

Run: `pnpm --filter @runsheet/dashboard test -- src/modules/partners/lib/partner-drawer-display.test.ts`

Expected: pass.

### Task 3: Partner Drawer File Split

**Files:**
- Create: `apps/dashboard/src/modules/partners/components/partner-drawer-types.ts`
- Create: `apps/dashboard/src/modules/partners/components/partner-drawer-header.tsx`
- Create: `apps/dashboard/src/modules/partners/components/partner-details-tab.tsx`
- Create: `apps/dashboard/src/modules/partners/components/partner-contacts-tab.tsx`
- Create: `apps/dashboard/src/modules/partners/components/partner-activity-tab.tsx`
- Create: `apps/dashboard/src/modules/partners/components/partner-editor-panes.tsx`
- Modify: `apps/dashboard/src/modules/partners/components/partner-drawer.tsx`

- [x] **Step 1: Move shared drawer types**

Move `PartnerContactRecord` and `PartnerDrawerCallbacks` into `partner-drawer-types.ts`. Keep the public callback shape unchanged.

- [x] **Step 2: Extract presentational and tab files**

Move `PartnerHeader`, `PartnerDetailsTab`, `PartnerContactsTab`, `ContactCard`, and `PartnerActivityTab` into their respective files. Keep imports local and keep `PartnerDrawerFrame` as the single exported public component from `partner-drawer.tsx`.

- [x] **Step 3: Extract editor and state panes**

Move `PartnerFormPane`, `PartnerContactFormPane`, `PartnerLoadingPane`, `PartnerErrorPane`, `PartnerNotFoundPane`, `Field`, `EditorHeader`, and `EditorFooter` into `partner-editor-panes.tsx`.

- [x] **Step 4: Verify the component contract**

Run: `pnpm --filter @runsheet/dashboard typecheck`

Expected: pass.

### Task 4: Final Verification

**Files:**
- All files touched above.

- [x] **Step 1: Run targeted dashboard tests**

Run: `pnpm --filter @runsheet/dashboard test -- src/modules/partners/lib/partner-drawer-display.test.ts src/modules/invite/lib/email.test.ts`

Expected: pass.

- [x] **Step 2: Run boundary and storybook coverage checks**

Run: `pnpm check:source-boundaries && pnpm check:storybook-boundaries && pnpm check:storybook-coverage`

Expected: pass.

- [x] **Step 3: Run fast repo verification**

Run: `pnpm verify:fast`

Expected: pass.
