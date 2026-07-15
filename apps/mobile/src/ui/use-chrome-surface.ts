import {
  isGlassEffectAPIAvailable,
  isLiquidGlassAvailable,
} from "expo-glass-effect";
import { Platform } from "react-native";
import { featureFlags } from "@/config/feature-flags";
import { type ChromeSurface, resolveChromeSurface } from "./chrome-surface";
import { useAccessibilitySettings } from "./use-accessibility-settings";

// Static for the process. isGlassEffectAPIAvailable guards iOS 26 beta builds
// where the Liquid Glass runtime API is missing and GlassView would crash.
const liquidGlassAvailable =
  Platform.OS === "ios" &&
  isLiquidGlassAvailable() &&
  isGlassEffectAPIAvailable();

/** Resolves the live chrome surface, reacting to the reduce-transparency setting. */
export const useChromeSurface = (): ChromeSurface => {
  const { reduceTransparency } = useAccessibilitySettings();
  return resolveChromeSurface({
    platform: Platform.OS === "android" ? "android" : "ios",
    glassChromeEnabled: featureFlags.mobileGlassChrome,
    liquidGlassAvailable,
    reduceTransparency,
  });
};
