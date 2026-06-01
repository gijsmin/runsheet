/**
 * Base + mobile CSS for transactional emails. Injected once via
 * `<Head><style>...</style></Head>` in `BaseLayout`.
 *
 * The non-media-query block at the top owns layout properties that need
 * to be overridable at the mobile breakpoint (page padding mainly). Inline
 * `style={}` on those elements would win over the @media block in clients
 * that don't honour `!important` over inline styles — putting the rule in
 * the same <style> block lets the @media override work universally.
 *
 * Everything inside the @media block is a mobile-specific override.
 * Apple Mail, iOS Mail and Gmail Mobile all parse this. Outlook desktop
 * strips it, but Outlook never goes below the desktop breakpoint anyway.
 *
 * Class names below are stable hooks — components MUST set them explicitly.
 * The breakpoint is fixed at 480px per docs/designs/emails/mobile-rules.png.
 */
export const emailCss = `
.eml-page {
  padding: 32px 16px 40px 16px;
}
@media only screen and (max-width: 480px) {
  .eml-page {
    padding: 0 !important;
  }
  .eml-card {
    border: 0 !important;
    border-radius: 0 !important;
  }
  .eml-card-body {
    padding: 20px 16px 16px 16px !important;
  }
  .eml-header {
    padding: 12px 16px !important;
    margin: 0 !important;
  }
  .eml-footer-outer {
    padding: 12px 16px 16px 16px !important;
  }
  .eml-title {
    font-size: 20px !important;
    line-height: 1.25 !important;
  }
  .eml-btn-wrap a,
  .eml-btn-group-cell a {
    display: block !important;
    width: 100% !important;
    box-sizing: border-box !important;
    text-align: center !important;
  }
  .eml-btn-group-cell {
    display: block !important;
    width: 100% !important;
    padding: 0 0 8px 0 !important;
  }
  .eml-btn-group-cell:last-child {
    padding-bottom: 0 !important;
  }
  .eml-btn-group-spacer {
    display: none !important;
  }
  .eml-meta-row,
  .eml-meta-row td {
    display: block !important;
    width: 100% !important;
    box-sizing: border-box !important;
  }
  .eml-meta-row {
    border-bottom: 1px solid #E8E8EA !important;
  }
  .eml-meta-row:last-child {
    border-bottom: 0 !important;
  }
  .eml-meta-row .eml-meta-label,
  .eml-meta-row .eml-meta-value {
    border-bottom: 0 !important;
  }
  .eml-meta-row .eml-meta-label {
    padding: 12px 16px 2px 16px !important;
  }
  .eml-meta-row .eml-meta-value {
    padding: 0 16px 12px 16px !important;
  }
  .eml-fallback a {
    word-break: break-all !important;
  }
  .eml-footer-band {
    padding: 14px 16px !important;
  }
}
`.trim();
