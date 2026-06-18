// Re-export the dashboard's real Storybook preview so the scoped reference
// renders every story exactly as the team sees it: it calls msw `initialize()`,
// registers `mswLoader`, applies the theme decorator, and wraps in
// `withAppProviders` (a no-op for @runsheet/ui stories — they never set
// `parameters.app`). A minimal preview broke every story at runtime because the
// re-exported base `addons` include msw-storybook-addon, whose loader runs for
// every story but needs `initialize()` to have been called.
//
// The dashboard preview imports its own `../src/styles.css`, which @imports
// `@runsheet/ui/styles.css` — so the converter's [CSS_FROM_STORYBOOK] scrape
// still harvests the design tokens + Tailwind output.
export * from "../../apps/dashboard/.storybook/preview";
export { default } from "../../apps/dashboard/.storybook/preview";
