import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { detectChangedServices } = require("./detect-changes.ts");

test("app source and database package changes rebuild affected Kamal apps", () => {
  const result = detectChangedServices(["apps/api/src/run.ts", "packages/database/src/schema/index.ts"]);

  assert.equal(result.apps.api.build, true);
  assert.equal(result.apps.api.deploy, true);
  assert.equal(result.apps.worker.build, true);
  assert.equal(result.apps.worker.deploy, true);
  assert.deepEqual(result.apps.web.reasons, []);
});

test("Kamal config change deploys without rebuilding", () => {
  const result = detectChangedServices(["infra/kamal/apps/api/config/deploy.yml"]);

  assert.equal(result.apps.api.build, false);
  assert.equal(result.apps.api.deploy, true);
});

test("secret-only production app change is deploy-only and approval gated", () => {
  const result = detectChangedServices(["infra/secrets/prd/worker.env.enc"]);

  assert.equal(result.apps.worker.build, false);
  assert.equal(result.apps.worker.deploy, true);
  assert.deepEqual(result.apps.worker.environments, ["prd"]);
  assert.equal(result.infra.manualApproval, true);
});

test("lockfile changes rebuild every app and Pages surface", () => {
  const result = detectChangedServices(["pnpm-lock.yaml"]);

  for (const app of ["api", "worker", "web", "dashboard", "external"]) {
    assert.equal(result.apps[app].build, true, `${app} should build`);
    assert.equal(result.apps[app].deploy, true, `${app} should deploy`);
  }
});

test("shared UI package rebuilds only Pages frontends", () => {
  const result = detectChangedServices(["packages/ui/src/components/button.tsx"]);

  assert.equal(result.apps.web.build, true);
  assert.equal(result.apps.dashboard.build, true);
  assert.equal(result.apps.external.build, true);
  assert.equal(result.apps.api.build, false);
  assert.equal(result.apps.worker.build, false);
});

test("deploy-pages workflow change rebuilds every Pages frontend", () => {
  const result = detectChangedServices([".github/workflows/deploy-pages.yml"]);

  for (const app of ["web", "dashboard", "external"]) {
    assert.equal(result.apps[app].build, true, `${app} should build`);
  }
  assert.equal(result.infra.pagesDeploy, true);
  assert.equal(result.apps.api.build, false);
});

test("kamal-deploy composite action change redeploys Kamal apps", () => {
  const result = detectChangedServices([".github/actions/kamal-deploy/action.yml"]);

  assert.equal(result.apps.api.deploy, true);
  assert.equal(result.apps.api.build, false);
  assert.equal(result.apps.worker.deploy, true);
  assert.equal(result.apps.worker.build, false);
});

test("Kamal deploy plumbing changes redeploy Kamal apps", () => {
  const result = detectChangedServices([
    ".github/actions/setup-kamal/action.yml",
    ".github/actions/setup-sops/action.yml",
    ".github/workflows/deploy-dev.yml",
    "infra/scripts/deploy-app",
  ]);

  assert.equal(result.apps.api.deploy, true);
  assert.equal(result.apps.api.build, false);
  assert.equal(result.apps.worker.deploy, true);
  assert.equal(result.apps.worker.build, false);
});

test("infra, ansible, and tools changes are classified separately", () => {
  const result = detectChangedServices([
    "infra/tofu/envs/dev/cloudflare/dns/main.tf",
    "infra/ansible/playbooks/site.yml",
    "infra/kamal/tools/docker-socket-proxy/config/deploy.yml",
  ]);

  assert.equal(result.infra.tofuPlan, true);
  assert.equal(result.infra.ansibleCheck, true);
  assert.equal(result.infra.toolsDeploy, true);
  assert.equal(result.infra.manualApproval, true);
});

test("tool deploy workflow and script are classified as tool deploys", () => {
  const result = detectChangedServices([
    ".github/workflows/deploy-tools.yml",
    "infra/scripts/deploy-tool",
  ]);

  assert.equal(result.infra.toolsDeploy, true);
  assert.equal(result.infra.manualApproval, true);
  assert.equal(result.apps.api.deploy, false);
});
