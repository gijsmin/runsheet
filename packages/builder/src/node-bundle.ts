import fs from "node:fs";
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
