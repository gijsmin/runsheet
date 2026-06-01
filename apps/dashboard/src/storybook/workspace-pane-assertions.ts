import { expect, waitFor } from "storybook/test";

/** Shared Storybook play-function assertions for the Workspace layout
 *  (`WorkspaceRoot` / `WorkspaceMain` / `WorkspaceSide`). Domain-neutral so both
 *  Items and Guestlists (and future master-detail surfaces) can reuse them. */

/** Wait for the side-pane slide-in transition to settle before measuring. */
export const waitForLayoutSettled = () =>
  new Promise<void>((resolve) => setTimeout(resolve, 300));

/** max-w-2xl (672px) + an 8px sub-pixel fudge. */
export const DETAIL_MAX_WIDTH = 680;

export const queryWorkspaceRoot = (root: HTMLElement) =>
  root.querySelector<HTMLElement>('[data-component="WorkspaceRoot"]');

export const queryPanes = (root: HTMLElement) =>
  Array.from(root.querySelectorAll<HTMLElement>("[data-pane]"));

export const queryDirectPanes = (root: HTMLElement) => {
  const workspaceRoot = queryWorkspaceRoot(root);
  if (!workspaceRoot) return [];
  return Array.from(workspaceRoot.children).filter(
    (child): child is HTMLElement =>
      child instanceof HTMLElement && child.dataset.pane !== undefined,
  );
};

export const queryMainPane = (root: HTMLElement) =>
  root.querySelector<HTMLElement>('[data-component="WorkspaceMain"]');

export const querySidePane = (root: HTMLElement) =>
  root.querySelector<HTMLElement>('[data-component="WorkspaceSide"]');

export const queryNestedPanes = (root: HTMLElement) =>
  Array.from(root.querySelectorAll<HTMLElement>("[data-pane] [data-pane]"));

export const expectSingleMain = (root: HTMLElement) => {
  expect(root.querySelectorAll("main")).toHaveLength(1);
};

export const expectNoNestedWorkspacePanes = (root: HTMLElement) => {
  expect(queryNestedPanes(root)).toHaveLength(0);
};

export const expectWorkspaceCloseButton = (root: HTMLElement) => {
  expect(
    root.querySelector('[data-component="WorkspaceCloseButton"]'),
  ).not.toBeNull();
};

/** The side pane is a width-animating clip wrapper: it carries the inset surface,
 *  stays `shrink-0`, and clips its fixed-width inner content (`overflow-hidden`)
 *  while its own width animates open/closed. Its rendered width stays capped (see
 *  `DETAIL_MAX_WIDTH` in `expectWorkspaceSplit`). */
export const expectWorkspaceSideContract = (side: HTMLElement) => {
  expect(side.className).toContain("shrink-0");
  expect(side.className).toContain("bg-sidebar-inset");
  expect(side.className).toContain("overflow-hidden");
};

/** Desktop list-only canvas: one transparent `WorkspaceRoot` div, exactly one
 *  pane (`WorkspaceMain[data-pane="main"]`), no `WorkspaceSide`, no nesting. */
export const expectWorkspaceListOnly = async (root: HTMLElement) => {
  await waitForLayoutSettled();
  expect(queryWorkspaceRoot(root)?.tagName).toBe("DIV");
  await waitFor(() => {
    expect(queryPanes(root)).toHaveLength(1);
    expect(queryDirectPanes(root)).toHaveLength(1);
  });
  expect(querySidePane(root)).toBeNull();
  expect(queryMainPane(root)?.dataset.pane).toBe("main");
  expect(queryDirectPanes(root)[0]).toBe(queryMainPane(root));
  expectSingleMain(root);
  expectNoNestedWorkspacePanes(root);
};

/** Desktop split canvas: `WorkspaceMain[data-pane="main"]` plus a capped
 *  `WorkspaceSide[data-pane="detail"]`, one `<main>` landmark, no nested panes. */
export const expectWorkspaceSplit = async (root: HTMLElement) => {
  await waitForLayoutSettled();
  await waitFor(() => {
    expect(queryPanes(root)).toHaveLength(2);
    expect(queryDirectPanes(root)).toHaveLength(2);
  });
  const side = querySidePane(root);
  const main = queryMainPane(root);
  expect(side).not.toBeNull();
  expect(side?.dataset.pane).toBe("detail");
  expect(main?.dataset.pane).toBe("main");
  expect(queryDirectPanes(root)).toEqual([main, side]);
  expectWorkspaceSideContract(side as HTMLElement);
  expectSingleMain(root);
  expectNoNestedWorkspacePanes(root);
  expect(
    side?.getBoundingClientRect().width ?? Number.POSITIVE_INFINITY,
  ).toBeLessThanOrEqual(DETAIL_MAX_WIDTH);
};

/** Mobile detail canvas: exactly one pane, `WorkspaceMain[data-pane="detail"]`,
 *  no `WorkspaceSide`. */
export const expectWorkspaceMobileDetail = async (root: HTMLElement) => {
  await waitForLayoutSettled();
  await waitFor(() => {
    expect(queryPanes(root)).toHaveLength(1);
    expect(queryDirectPanes(root)).toHaveLength(1);
  });
  expect(querySidePane(root)).toBeNull();
  expect(queryMainPane(root)?.dataset.pane).toBe("detail");
  expect(queryDirectPanes(root)[0]).toBe(queryMainPane(root));
  expectSingleMain(root);
  expectNoNestedWorkspacePanes(root);
};

/** Mobile list canvas: exactly one pane, `WorkspaceMain[data-pane="main"]`,
 *  no `WorkspaceSide`. */
export const expectWorkspaceMobileList = async (root: HTMLElement) => {
  await waitForLayoutSettled();
  await waitFor(() => {
    expect(queryPanes(root)).toHaveLength(1);
    expect(queryDirectPanes(root)).toHaveLength(1);
  });
  expect(querySidePane(root)).toBeNull();
  expect(queryMainPane(root)?.dataset.pane).toBe("main");
  expect(queryDirectPanes(root)[0]).toBe(queryMainPane(root));
  expectSingleMain(root);
  expectNoNestedWorkspacePanes(root);
};
