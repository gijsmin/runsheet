import { usePersistedOperations } from "@graphql-yoga/plugin-persisted-operations";
import type { Plugin } from "graphql-yoga";

/** Manifest of persisted documentId -> GraphQL document text (build-generated). */
export type PersistedOperationManifest = Record<string, string>;

/**
 * Merges per-client manifests (dashboard, mobile) into one allowlist. Each
 * client generates its own file independently; documentIds are operation
 * names, so client prefixes (e.g. `Mobile*`) keep them disjoint. A colliding
 * id with a different document is a build error — merging runs at module
 * init, so a collision fails boot loudly instead of silently shadowing an
 * operation. Identical duplicates are tolerated (re-generated same document).
 */
export const mergePersistedOperationManifests = (
  ...manifests: PersistedOperationManifest[]
): PersistedOperationManifest => {
  const merged: PersistedOperationManifest = {};
  for (const manifest of manifests) {
    for (const [documentId, document] of Object.entries(manifest)) {
      const existing = merged[documentId];
      if (existing !== undefined && existing !== document) {
        throw new Error(
          `Persisted operation manifests collide on documentId "${documentId}" with different documents`,
        );
      }
      merged[documentId] = document;
    }
  }
  return merged;
};

/**
 * Enforces the persisted-operation allowlist. The dashboard authors every
 * operation as a gql.tada persisted document and sends only its documentId (the
 * operation name) under `extensions.persistedQuery.sha256Hash`; the server maps
 * that id to a document via the build-generated manifest and executes only
 * operations present there.
 *
 * `allowArbitrary` keeps ad-hoc operations working outside production (GraphiQL,
 * local tooling). In production it is false, so any operation not in the
 * manifest is rejected with `PersistedQueryOnly` — arbitrary queries cannot run.
 * Document validation is left on so the depth limit still applies to every
 * executed operation.
 */
export const usePersistedOperationAllowlist = (
  manifest: PersistedOperationManifest,
  allowArbitrary: boolean,
): Plugin =>
  usePersistedOperations({
    extractPersistedOperationId: (params) => {
      const persistedQuery = (
        params.extensions as
          | { persistedQuery?: { sha256Hash?: unknown } }
          | undefined
      )?.persistedQuery;
      return typeof persistedQuery?.sha256Hash === "string"
        ? persistedQuery.sha256Hash
        : null;
    },
    getPersistedOperation: (key) => manifest[key] ?? null,
    allowArbitraryOperations: allowArbitrary,
  });
