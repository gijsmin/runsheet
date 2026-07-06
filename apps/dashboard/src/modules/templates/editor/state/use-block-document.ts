import type {
  BlockNode,
  TemplateDocument,
  TemplateType,
} from "@runsheet/validation";
import { useCallback, useMemo, useRef, useState } from "react";
import {
  duplicateBlock,
  insertAfter,
  moveBlock,
  removeBlock,
  reorderByIds,
  replaceNode,
} from "./block-operations";
import {
  blocksToDocument,
  createIdFactory,
  documentToBlocks,
  type EditorBlock,
  type IdFactory,
} from "./editor-block";

export type BlockDocumentApi = {
  blocks: EditorBlock[];
  selectedId: string | null;
  selected: EditorBlock | null;
  select: (id: string | null) => void;
  /** Inserts a node (after `afterId`, else at the end), selects it, returns its id. */
  insert: (node: BlockNode, afterId?: string | null) => string;
  replace: (id: string, node: BlockNode) => void;
  remove: (id: string) => void;
  duplicate: (id: string) => void;
  move: (id: string, direction: "up" | "down") => void;
  reorder: (orderedIds: string[]) => void;
  /** Lazy getter for the current strict `TemplateDocument` (editor-local ids dropped). */
  getDocument: () => TemplateDocument;
};

/**
 * The block-card editor's source of truth: a reducer-like store over the
 * top-level block array plus selection. The single mutation path keeps the
 * editor from ever holding two sources of truth. `onChange` fires (with a lazy
 * document getter) only on a real change — matching the form's dirty/save
 * contract — and never on mount.
 */
export const useBlockDocument = (options: {
  content: TemplateDocument;
  templateType: TemplateType;
  onChange?: (getDocument: () => TemplateDocument) => void;
  idFactory?: IdFactory;
}): BlockDocumentApi => {
  const { templateType } = options;
  const nextId = useMemo(
    () => options.idFactory ?? createIdFactory(),
    [options.idFactory],
  );
  const [blocks, setBlocks] = useState<EditorBlock[]>(() =>
    documentToBlocks(options.content, templateType, nextId),
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const blocksRef = useRef(blocks);
  const onChangeRef = useRef(options.onChange);
  onChangeRef.current = options.onChange;

  const getDocument = useCallback(
    () => blocksToDocument(blocksRef.current),
    [],
  );

  // Commits a new block array. Skips when the operation was a no-op (same ref),
  // so a disallowed action never marks the document dirty.
  const commit = useCallback(
    (next: EditorBlock[]) => {
      if (next === blocksRef.current) return;
      blocksRef.current = next;
      setBlocks(next);
      onChangeRef.current?.(getDocument);
    },
    [getDocument],
  );

  const select = useCallback((id: string | null) => setSelectedId(id), []);

  const insert = useCallback(
    (node: BlockNode, afterId: string | null = null): string => {
      const id = nextId();
      commit(insertAfter(blocksRef.current, afterId, { id, node }));
      setSelectedId(id);
      return id;
    },
    [commit, nextId],
  );

  const replace = useCallback(
    (id: string, node: BlockNode) =>
      commit(replaceNode(blocksRef.current, id, node)),
    [commit],
  );

  const remove = useCallback(
    (id: string) => {
      commit(removeBlock(blocksRef.current, id, templateType));
      setSelectedId((current) => (current === id ? null : current));
    },
    [commit, templateType],
  );

  const duplicate = useCallback(
    (id: string) =>
      commit(duplicateBlock(blocksRef.current, id, nextId(), templateType)),
    [commit, nextId, templateType],
  );

  const move = useCallback(
    (id: string, direction: "up" | "down") =>
      commit(moveBlock(blocksRef.current, id, direction, templateType)),
    [commit, templateType],
  );

  const reorder = useCallback(
    (orderedIds: string[]) =>
      commit(reorderByIds(blocksRef.current, orderedIds, templateType)),
    [commit, templateType],
  );

  const selected = useMemo(
    () => blocks.find((block) => block.id === selectedId) ?? null,
    [blocks, selectedId],
  );

  return {
    blocks,
    selectedId,
    selected,
    select,
    insert,
    replace,
    remove,
    duplicate,
    move,
    reorder,
    getDocument,
  };
};
