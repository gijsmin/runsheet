import { BlurView } from "expo-blur";
import { GlassView } from "expo-glass-effect";
import { StyleSheet, View } from "react-native";
import { useTheme } from "@/theme/theme-provider";
import { useChromeSurface } from "./use-chrome-surface";

/**
 * Fills the tab bar (or any owned chrome) behind its content per the resolved
 * surface: liquid glass on iOS 26, blur + tint overlay on older iOS, a
 * deliberate opaque Material surface on Android and under reduced transparency.
 * Passed to Tabs' `tabBarBackground`. Never used inside list cells.
 */
export const TabBarBackground = () => {
  const { theme } = useTheme();
  const surface = useChromeSurface();

  if (surface === "glass") {
    return <GlassView style={StyleSheet.absoluteFill} />;
  }

  if (surface === "blur") {
    return (
      <>
        <BlurView
          intensity={80}
          style={StyleSheet.absoluteFill}
          tint={theme.scheme === "dark" ? "dark" : "light"}
        />
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: theme.colors.surfaceGlass },
          ]}
        />
      </>
    );
  }

  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        { backgroundColor: theme.colors.surface },
      ]}
    />
  );
};
