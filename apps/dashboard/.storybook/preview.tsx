import { withThemeByClassName } from "@storybook/addon-themes";
import type { Preview } from "@storybook/react-vite";
import { initialize, mswLoader } from "msw-storybook-addon";
import { withAppProviders } from "../src/storybook/decorators/withAppProviders";
import "../src/styles.css";

initialize({
  onUnhandledRequest: "bypass",
});

const preview = {
  decorators: [
    withThemeByClassName({
      themes: {
        light: "",
        dark: "dark",
      },
      defaultTheme: "light",
      parentSelector: "html",
    }),
    withAppProviders(),
  ],
  loaders: [mswLoader],
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    docs: {
      toc: true,
    },
    viewport: {
      options: {
        mobileSm: {
          name: "Mobile 320",
          styles: { width: "320px", height: "100%" },
          type: "mobile",
        },
        mobileLg: {
          name: "Mobile 414",
          styles: { width: "414px", height: "100%" },
          type: "mobile",
        },
        tablet: {
          name: "Tablet 768",
          styles: { width: "768px", height: "100%" },
          type: "tablet",
        },
        desktop: {
          name: "Desktop 1024",
          styles: { width: "1024px", height: "100%" },
          type: "desktop",
        },
        desktopLg: {
          name: "Desktop 1440",
          styles: { width: "1440px", height: "100%" },
          type: "desktop",
        },
        ultrawide: {
          name: "Ultrawide 1920",
          styles: { width: "1920px", height: "1080px" },
          type: "desktop",
        },
      },
    },
    a11y: {
      // Temporary baseline while known violations are audited. Flip to
      // "error" after the first remediation pass, or set per-story via
      // `parameters.a11y.test` on stories that are already clean.
      test: "todo",
    },
    options: {
      storySort: {
        order: [
          "UI",
          ["Feedback", "Forms", "Data Display", "Layout"],
          "Dashboard",
          [
            "Data Display",
            "Routing",
            "Events",
            "Items",
            "Billing",
            "Guestlists",
          ],
        ],
      },
    },
    msw: {
      handlers: [],
    },
  },
} satisfies Preview;

export default preview;
