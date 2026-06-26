/**
 * The Runsheet glyph mark — a small dark rounded tile. The paths are copied from
 * `apps/web/public/logo/icon-canvas-black.svg` (apps/external must not import
 * across apps), rendered at 18px to match the design's footer wordmark.
 */
const RunsheetMark = () => (
  <svg viewBox="0 0 28 28" aria-hidden="true" className="size-[18px] shrink-0">
    <rect width="28" height="28" rx="7" ry="7" fill="#141418" />
    <path
      d="M6.84444,7.15556h0c.7732,0,1.4.6268,1.4,1.4v10.42222c0,.7732-.6268,1.4-1.4,1.4h0c-.7732,0-1.4-.6268-1.4-1.4v-10.42222c0-.7732.6268-1.4,1.4-1.4Z"
      fill="#fff"
    />
    <path
      d="M12.21111,7.15556h8.24444c.94502,0,1.71111.76609,1.71111,1.71111h0c0,.94502-.76609,1.71111-1.71111,1.71111h-8.24444c-.94502,0-1.71111-.76609-1.71111-1.71111h0c0-.94502.76609-1.71111,1.71111-1.71111Z"
      fill="#fff"
    />
    <path
      d="M12.21111,12.36667h5.52222c.94502,0,1.71111.76609,1.71111,1.71111h0c0,.94502-.76609,1.71111-1.71111,1.71111h-5.52222c-.94502,0-1.71111-.76609-1.71111-1.71111h0c0-.94502.76609-1.71111,1.71111-1.71111Z"
      fill="#fff"
    />
    <path
      d="M12.21111,17.57778h3.18889c.94502,0,1.71111.76609,1.71111,1.71111h0c0,.94502-.76609,1.71111-1.71111,1.71111h-3.18889c-.94502,0-1.71111-.76609-1.71111-1.71111h0c0-.94502.76609-1.71111,1.71111-1.71111Z"
      fill="#fff"
    />
  </svg>
);

/**
 * The "Powered by Runsheet" wordmark, shared by every external surface: the
 * dark glyph mark followed by the text, with "Runsheet" weighted. Each caller
 * owns the wrapping element's color/spacing — the template renderer themes the
 * text via `--tpl-muted` and clamps it to the content width; the external state
 * pages render it muted on the page background. The accessible string stays
 * exactly "Powered by Runsheet".
 */
export const PoweredByRunsheet = () => (
  <span className="inline-flex items-center gap-2">
    <RunsheetMark />
    <span aria-hidden="true">
      Powered by <b className="font-semibold">Runsheet</b>
    </span>
  </span>
);
