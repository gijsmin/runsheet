import type { ExpoConfig } from "expo/config";

const config: ExpoConfig = {
  name: "Runsheet",
  slug: "runsheet",
  version: "0.1.0",
  // Unlocked so phones support landscape and tablets can rotate freely. Layout
  // adapts by available width (see src/ui/layout), never by device or a locked
  // orientation. iPad-specific layout ships behind mobileTabletSplitView.
  orientation: "default",
  icon: "./assets/images/icon.png",
  scheme: "runsheet",
  userInterfaceStyle: "automatic",
  ios: {
    bundleIdentifier: "events.runsheet.mobile",
    // Native iPad app (UIDeviceFamily 1,2) — without this iPadOS letterboxes
    // the app in iPhone-compatibility mode and the split view can never run.
    supportsTablet: true,
  },
  android: {
    package: "events.runsheet.mobile",
    allowBackup: false,
    adaptiveIcon: {
      backgroundColor: "#5b5bd6",
      foregroundImage: "./assets/images/android-icon-foreground.png",
      monochromeImage: "./assets/images/android-icon-monochrome.png",
    },
    predictiveBackGestureEnabled: true,
  },
  plugins: [
    "expo-router",
    "expo-secure-store",
    ["expo-sqlite", { useSQLCipher: true }],
    "@react-native-community/datetimepicker",
    "@sentry/react-native/expo",
    [
      "expo-splash-screen",
      {
        image: "./assets/images/splash-icon.png",
        imageWidth: 120,
        backgroundColor: "#ffffff",
        dark: { backgroundColor: "#08090c" },
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
};

// Expo requires the config as the default export.
export default config;
