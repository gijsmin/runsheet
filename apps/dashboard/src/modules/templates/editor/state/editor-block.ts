import {
  type BlockNode,
  normalizeTemplateDocument,
  TEMPLATE_DOCUMENT_VERSION,
  type TemplateDocument,
  type TemplateType,
} from "@runsheet/validation";

/**
 * A top-level document block paired with an editor-local id. The id is the React
 * key, selection handle, and drag id — it is **never persisted** (stripped by
 * `blocksToDocument`), so the strict `TemplateDocument` round-trips byte-clean.
 */
export type EditorBlock = { id: string; node: BlockNode };

/** Generates editor-local ids. Injectable so tests stay deterministic. */
export type IdFactory = () => string;

/** Default id factory (editor-local ids are never serialized). */
export const createIdFactory = (): IdFactory => () => crypto.randomUUID();

/**
 * Normalizes a persisted document to the section model (so older flat documents
 * open correctly) and pairs each top-level block with a fresh editor-local id.
 */
export const documentToBlocks = (
  document: TemplateDocument,
  templateType: TemplateType,
  nextId: IdFactory,
): EditorBlock[] =>
  normalizeTemplateDocument(document, templateType).content.map((node) => ({
    id: nextId(),
    node,
  }));

/** Rebuilds the strict, persisted `TemplateDocument` (editor-local ids dropped). */
export const blocksToDocument = (
  blocks: readonly EditorBlock[],
): TemplateDocument => ({
  type: "doc",
  version: TEMPLATE_DOCUMENT_VERSION,
  content: blocks.map((block) => block.node),
});
