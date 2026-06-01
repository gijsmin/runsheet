import fs from "node:fs";
import { sentryEsbuildPlugin } from "@sentry/esbuild-plugin";
import esbuild, { type Plugin } from "esbuild";
import { createPackageExternalPlugin } from "./package-external";
import { findRelativeWorkspaceRoot } from "./workspace-root";

export type NodeBundleOptions = {
  entryPoints: string[];
  outdir: string;
  bundledWorkspaceScopes?: readonly string[];
  external?: readonly string[];
  clean?: boolean;
  tsconfig?: string;
};

const cjsCompatBanner = [
  "import { createRequire as __nodeCreateRequire } from 'node:module';",
  "const require = __nodeCreateRequire(import.meta.url);",
  "const __dirname = new URL('.', import.meta.url).pathname;",
].join("\n");

/** Bundles a Node service while leaving third-party packages external. */
export const buildNodeBundle = async (
  options: NodeBundleOptions,
): Promise<string[]> => {
  if (options.clean ?? true) {
    fs.rmSync(options.outdir, { recursive: true, force: true });
  }

  const bundledWorkspaceScopes = options.bundledWorkspaceScopes ?? [
    "@runsheet",
  ];

  const plugins: Plugin[] = [
    createPackageExternalPlugin({
      bundledWorkspaceScopes,
      internalImportPrefixes: ["@/", "@generated/", "@test/"],
    }),
  ];

  // Upload source maps to Sentry as part of the build when credentials are
  // present (CI/Docker with SENTRY_AUTH_TOKEN); a no-op locally. Reads
  // SENTRY_ORG / SENTRY_PROJECT / SENTRY_RELEASE from the environment so the
  // uploaded release matches the one the running service reports.
  if (process.env.SENTRY_AUTH_TOKEN) {
    plugins.push(sentryEsbuildPlugin());
  }

  const result = await esbuild.build({
    entryPoints: options.entryPoints,
    bundle: true,
    platform: "node",
    format: "esm",
    target: "node24",
    outdir: options.outdir,
    logLevel: "info",
    metafile: true,
    sourcemap: true,
    tsconfig: options.tsconfig ?? "tsconfig.json",
    sourceRoot: findRelativeWorkspaceRoot(),
    external: [...(options.external ?? [])],
    banner: {
      js: cjsCompatBanner,
    },
    plugins,
  });

  return Object.keys(result.metafile.outputs);
};
