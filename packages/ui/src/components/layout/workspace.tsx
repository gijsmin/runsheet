import {
  type ComponentPropsWithoutRef,
  type ReactNode,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useMediaQuery } from "../../hooks/use-media-query";
import { cn } from "../../lib/utils";
import { AnimatePresence, motion, useReducedMotion } from "../../motion/react";
import { paneRevealTransition } from "../../motion/transitions";

/** Breakpoint at/above which the workspace renders a desktop split (main + side
 *  panes). Shared by `WorkspaceRoot` (animation-presence key) and consuming pages
 *  (split vs single-pane decision) so the split point is defined once. Set to
 *  1280 (not 1024): at 1024 the ~244px sidebar plus a capped detail pane leaves
 *  the list pane unusably narrow (~168px measured), so the split waits for 1280. */
export const WORKSPACE_DESKTOP_QUERY = "(min-width: 1280px)";

/** SidebarInset-like surface shared by both workspace panes: rounded desktop
 *  corners, hairline border, inset background, and the v2.5 §12 documented inset
 *  shadow. */
export const WORKSPACE_PANE_SURFACE =
  "relative isolate flex min-h-0 min-w-0 flex-col overflow-hidden bg-sidebar-inset sm:rounded-xl sm:border-[0.5px] sm:border-sidebar-inset-border sm:shadow-sidebar-inset";

type WorkspaceRootProps = {
  children: ReactNode;
  className?: string;
};

/** Transparent layout container for a workspace surface. Renders as a `div`
 *  (NOT a landmark) and arranges its pane children in a row on desktop, stacked
 *  on mobile, with grey gutters between them. Owns the `AnimatePresence`
 *  boundary for the detail pane; the boundary is keyed by breakpoint so crossing
 *  it fully remounts presence (a desktop side mid-exit can never overlap the
 *  mobile main). Pane children must be direct children of this component. */
export const WorkspaceRoot = ({ children, className }: WorkspaceRootProps) => {
  const isDesktop = useMediaQuery(WORKSPACE_DESKTOP_QUERY);
  return (
    <div
      data-component="WorkspaceRoot"
      className={cn(
        "relative flex min-h-0 min-w-0 flex-1 flex-col gap-2 overflow-hidden bg-sidebar sm:p-2 md:gap-3 md:p-3 lg:flex-row",
        className,
      )}
    >
      <AnimatePresence key={isDesktop ? "desktop" : "mobile"} initial={false}>
        {children}
      </AnimatePresence>
    </div>
  );
};

type WorkspaceMainProps = {
  /** `"main"` on desktop/list; `"detail"` on mobile detail routes where the
   *  detail editor becomes the page's primary content. Defaults to `"main"`. */
  pane?: "main" | "detail";
  children: ReactNode;
  className?: string;
};

/** Primary workspace pane, rendered as the single `<main>` landmark. Never
 *  animated — on mobile its content swaps in place. */
export const WorkspaceMain = ({
  pane = "main",
  children,
  className,
}: WorkspaceMainProps) => (
  <main
    data-component="WorkspaceMain"
    data-pane={pane}
    className={cn(WORKSPACE_PANE_SURFACE, className)}
  >
    {children}
  </main>
);

type WorkspaceSideProps = {
  children: ReactNode;
  /** Caller-owned fixed width for the detail surface (e.g.
   *  `w-[36rem] xl:w-[42rem]`). Applied to the inner surface so the `<aside>`
   *  can animate its own width 0 ↔ this value without the content reflowing.
   *  Use a fixed `w-*`, not `w-full`/`max-w-*`, so the width is measurable. */
  className?: string;
};

/** Optional desktop detail pane, rendered as a complementary `<aside>`. Reveals
 *  by animating its `width` (0 ↔ auto) plus opacity, so the sibling `flex-1`
 *  main pane resizes in lockstep — the panes move together instead of the list
 *  snapping narrow first. The aside clips (`overflow-hidden`, from
 *  `WORKSPACE_PANE_SURFACE`) a fixed-width inner surface, so the detail content
 *  never squishes during the reveal. Reduced motion collapses the duration. */
export const WorkspaceSide = ({ children, className }: WorkspaceSideProps) => {
  const reduceMotion = useReducedMotion();
  const innerRef = useRef<HTMLDivElement>(null);
  // The aside animates its own width between 0 and the inner surface's fixed
  // width. We measure that width (rather than animating to `"auto"`) because
  // `AnimatePresence` cannot complete an exit that animates *from* `"auto"`, so
  // the pane would stay mounted on close. A ResizeObserver keeps it correct
  // across the `xl` width step.
  const [openWidth, setOpenWidth] = useState<number | undefined>(undefined);
  useLayoutEffect(() => {
    const inner = innerRef.current;
    if (!inner) return;
    const measure = () => setOpenWidth(inner.offsetWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(inner);
    return () => observer.disconnect();
  }, []);

  return (
    <motion.aside
      data-component="WorkspaceSide"
      data-pane="detail"
      initial={{ width: 0, opacity: 0 }}
      animate={{ width: openWidth ?? 0, opacity: openWidth ? 1 : 0 }}
      exit={{ width: 0, opacity: 0 }}
      transition={reduceMotion ? { duration: 0 } : paneRevealTransition}
      className={cn(WORKSPACE_PANE_SURFACE, "shrink-0")}
    >
      <div
        ref={innerRef}
        className={cn("flex min-h-0 flex-1 flex-col", className)}
      >
        {children}
      </div>
    </motion.aside>
  );
};

/** Scrollable body region shared by both panes; the only part that scrolls so
 *  topbars and footers stay pinned. */
export const WorkspacePaneBody = ({
  className,
  ...rest
}: ComponentPropsWithoutRef<"div">) => (
  <div
    className={cn(
      "min-h-0 flex-1 overflow-y-auto overscroll-contain",
      className,
    )}
    {...rest}
  />
);

/** Pinned footer band shared by both panes (e.g. a detail action bar). */
export const WorkspacePaneFooter = ({
  className,
  ...rest
}: ComponentPropsWithoutRef<"footer">) => (
  <footer
    className={cn(
      "flex flex-none items-center gap-3 border-t border-border-1 bg-canvas px-4 py-3",
      className,
    )}
    {...rest}
  />
);
