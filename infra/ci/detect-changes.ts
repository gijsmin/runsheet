#!/usr/bin/env node
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");

const APPS = ["api", "worker", "web", "dashboard", "external"];
const KAMAL_APPS = new Set(["api", "worker"]);
const KAMAL_APP_DEPLOY_PATHS = [
  ".github/actions/kamal-deploy/",
  ".github/actions/setup-kamal/",
  ".github/actions/setup-sops/",
];
const KAMAL_APP_DEPLOY_FILES = new Set([
  ".github/workflows/deploy-dev.yml",
  ".github/workflows/deploy-prd.yml",
  "infra/scripts/deploy-app",
  "infra/scripts/rollback-app",
]);
const TOOL_DEPLOY_FILES = new Set([
  ".github/workflows/deploy-tools.yml",
  "infra/scripts/deploy-tool",
]);

const PACKAGE_TO_APPS = {
  auth: ["api", "worker"],
  billing: ["api", "worker"],
  builder: ["api", "worker"],
  config: ["api", "worker"],
  database: ["api", "worker"],
  email: ["api", "worker"],
  i18n: ["api", "worker", "dashboard"],
  i18n2: ["web"],
  observability: ["api", "worker"],
  pubsub: ["api", "worker"],
  "template-renderer": ["api", "dashboard", "external"],
  tsconfig: APPS,
  ui: ["web", "dashboard", "external"],
  validation: ["api", "worker", "dashboard", "external"],
};

function createResult() {
  return {
    apps: Object.fromEntries(
      APPS.map((app) => [
        app,
        {
          build: false,
          deploy: false,
          environments: [],
          reasons: [],
        },
      ]),
    ),
    infra: {
      tofuPlan: false,
      ansibleCheck: false,
      toolsDeploy: false,
      pagesDeploy: false,
      manualApproval: false,
      reasons: [],
    },
  };
}

function addUnique(list, value) {
  if (!list.includes(value)) list.push(value);
}

function markApp(result, app, options) {
  const target = result.apps[app];
  if (!target) return;
  if (options.build) target.build = true;
  if (options.deploy || options.build) target.deploy = true;
  if (options.environment) addUnique(target.environments, options.environment);
  addUnique(target.reasons, options.reason);
}

function markApps(result, apps, options) {
  for (const app of apps) markApp(result, app, options);
}

function markInfra(result, key, reason, manual = false) {
  result.infra[key] = true;
  addUnique(result.infra.reasons, reason);
  if (manual) result.infra.manualApproval = true;
}

function secretEnvironment(path) {
  const match = path.match(/^infra\/secrets\/(dev|prd)\//);
  return match ? match[1] : undefined;
}

function detectChangedServices(paths) {
  const result = createResult();

  for (const path of paths.map((p) => p.trim()).filter(Boolean)) {
    if (
      path === "pnpm-lock.yaml" ||
      path === "package.json" ||
      path === "pnpm-workspace.yaml" ||
      path === "turbo.json"
    ) {
      markApps(result, APPS, { build: true, reason: path });
      continue;
    }

    const appMatch = path.match(/^apps\/([^/]+)\//);
    if (appMatch && APPS.includes(appMatch[1])) {
      markApp(result, appMatch[1], {
        build: true,
        reason: `apps/${appMatch[1]}/**`,
      });
      continue;
    }

    const packageMatch = path.match(/^packages\/([^/]+)\//);
    if (packageMatch) {
      const pkg = packageMatch[1];
      const apps = PACKAGE_TO_APPS[pkg] || APPS;
      markApps(result, apps, { build: true, reason: `packages/${pkg}/**` });
      continue;
    }

    const kamalAppMatch = path.match(/^infra\/kamal\/apps\/([^/]+)\//);
    if (kamalAppMatch && KAMAL_APPS.has(kamalAppMatch[1])) {
      markApp(result, kamalAppMatch[1], { deploy: true, reason: path });
      continue;
    }

    const appSecretMatch = path.match(
      /^infra\/secrets\/(dev|prd)\/(api|worker)\.env\.enc$/,
    );
    if (appSecretMatch) {
      markApp(result, appSecretMatch[2], {
        deploy: true,
        environment: appSecretMatch[1],
        reason: path,
      });
      if (appSecretMatch[1] === "prd") result.infra.manualApproval = true;
      continue;
    }

    if (/^infra\/secrets\/(dev|prd)\/tools-[^/]+\.env\.enc$/.test(path)) {
      markInfra(result, "toolsDeploy", path, true);
      const env = secretEnvironment(path);
      if (env === "prd") result.infra.manualApproval = true;
      continue;
    }

    if (path.startsWith("infra/kamal/tools/")) {
      markInfra(result, "toolsDeploy", "infra/kamal/tools/**", true);
      continue;
    }

    if (TOOL_DEPLOY_FILES.has(path)) {
      markInfra(result, "toolsDeploy", path, true);
      continue;
    }

    if (path.startsWith("infra/tofu/")) {
      markInfra(result, "tofuPlan", "infra/tofu/**", true);
      continue;
    }

    if (path.startsWith("infra/ansible/")) {
      markInfra(result, "ansibleCheck", "infra/ansible/**", true);
      continue;
    }

    if (
      path.startsWith("infra/taskfile/") ||
      path.startsWith("infra/scripts/") ||
      path.startsWith("infra/ci/") ||
      path === "Taskfile.yml"
    ) {
      addUnique(result.infra.reasons, path);
      continue;
    }

    if (path === ".github/workflows/deploy-pages.yml") {
      markApps(result, ["web", "dashboard", "external"], {
        build: true,
        reason: path,
      });
      result.infra.pagesDeploy = true;
      continue;
    }

    if (
      KAMAL_APP_DEPLOY_FILES.has(path) ||
      KAMAL_APP_DEPLOY_PATHS.some((prefix) => path.startsWith(prefix))
    ) {
      markApps(result, [...KAMAL_APPS], { deploy: true, reason: path });
    }
  }

  return result;
}

function changedFilesFromGit(base, head) {
  const output = execFileSync(
    "git",
    ["diff", "--name-only", `${base}...${head}`],
    { encoding: "utf8" },
  );
  return output.split(/\r?\n/).filter(Boolean);
}

function parseArgs(argv) {
  const args = [...argv];
  if (args.includes("--stdin")) return { stdin: true };

  const filesIndex = args.indexOf("--files");
  if (filesIndex !== -1) return { files: args.slice(filesIndex + 1) };

  const baseIndex = args.indexOf("--base");
  const headIndex = args.indexOf("--head");
  const base =
    baseIndex === -1
      ? process.env.BASE_SHA || process.env.GITHUB_BASE_REF || "origin/main"
      : args[baseIndex + 1];
  const head =
    headIndex === -1
      ? process.env.HEAD_SHA || process.env.GITHUB_SHA || "HEAD"
      : args[headIndex + 1];
  return { base, head };
}

function main() {
  const parsed = parseArgs(process.argv.slice(2));
  let files: string[];
  if (parsed.stdin) {
    files = fs.readFileSync(0, "utf8").split(/\r?\n/).filter(Boolean);
  } else if (parsed.files) {
    files = parsed.files;
  } else {
    files = changedFilesFromGit(parsed.base, parsed.head);
  }

  process.stdout.write(
    `${JSON.stringify(detectChangedServices(files), null, 2)}\n`,
  );
}

if (require.main === module) main();

module.exports = {
  detectChangedServices,
};
