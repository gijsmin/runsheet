import { buildNodeBundle, type NodeBundleOptions } from "./node-bundle";

export type DockerBuildOptions =
  | NodeBundleOptions
  | (Omit<NodeBundleOptions, "entryPoints"> & {
      entryPoint: string;
    });

/** Bundles one or more Node entry points for a production Docker image. */
export const buildDocker = async (
  options: DockerBuildOptions,
): Promise<string[]> => {
  if ("entryPoints" in options) {
    return buildNodeBundle(options);
  }

  const { entryPoint, ...bundleOptions } = options;

  return buildNodeBundle({
    ...bundleOptions,
    entryPoints: [entryPoint],
  });
};
