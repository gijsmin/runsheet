import type { ExpoConfig } from "expo/config";

const config: ExpoConfig = {
  name: "Runsheet",
  slug: "runsheet",
  version: "0.1.0",
  orientation: "portrait",
  icon: "./assets/images/icon.png",
  scheme: "runsheet",
  userInterfaceStyle: "automatic",
  ios: {
    bundleIdentifier: "events.runsheet.mobile",
    supportsTablet: false,
  },
  android: {
    package: "events.runsheet.mobile",
    adaptiveIcon: {
      backgroundColor: "#5b5bd6",
      foregroundImage: "./assets/images/android-icon-foreground.png",
      monochromeImage: "./assets/images/android-icon-monochrome.png",
    },
    predictiveBackGestureEnabled: false,
  },
  plugins: [
    "expo-router",
    "expo-secure-store",
    "expo-sqlite",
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
