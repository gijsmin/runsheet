import { builtinModules } from "node:module";
import type { Plugin } from "esbuild";

type PackageExternalOptions = {
  bundledWorkspaceScopes: readonly string[];
  internalImportPrefixes?: readonly string[];
};

const nodeBuiltinSpecifiers = new Set([
  ...builtinModules,
  ...builtinModules.map((moduleName) => `node:${moduleName}`),
]);

const getPackageName = (specifier: string): string => {
  if (specifier.startsWith("@")) {
    return specifier.split("/").slice(0, 2).join("/");
  }

  return specifier.split("/")[0] ?? specifier;
};

const isRelativeOrAbsolute = (specifier: string): boolean =>
  specifier.startsWith(".") ||
  specifier.startsWith("/") ||
  /^[a-zA-Z]:[\\/]/.test(specifier);

const isBundledWorkspacePackage = (
  packageName: string,
  scopes: readonly string[],
): boolean =>
  scopes.some(
    (scope) => packageName === scope || packageName.startsWith(`${scope}/`),
  );

/** Decides whether an import should stay as a runtime package import. */
export const shouldExternalizeImport = (
  specifier: string,
  options: PackageExternalOptions,
): boolean => {
  if (nodeBuiltinSpecifiers.has(specifier)) {
    return true;
  }

  if (
    isRelativeOrAbsolute(specifier) ||
    specifier.startsWith("#") ||
    options.internalImportPrefixes?.some((prefix) =>
      specifier.startsWith(prefix),
    )
  ) {
    return false;
  }

  const packageName = getPackageName(specifier);

  return !isBundledWorkspacePackage(
    packageName,
    options.bundledWorkspaceScopes,
  );
};

/** Creates an esbuild plugin that bundles workspace packages only. */
export const createPackageExternalPlugin = (
  options: PackageExternalOptions,
): Plugin => ({
  name: "runsheet-package-external",
  setup(build) {
    build.onResolve({ filter: /.*/ }, (args) => {
      if (shouldExternalizeImport(args.path, options)) {
        return {
          path: args.path,
          external: true,
        };
      }

      return undefined;
    });
  },
});
