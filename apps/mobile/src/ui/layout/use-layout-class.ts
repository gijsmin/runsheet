import { useWindowDimensions } from "react-native";
import { featureFlags } from "@/config/feature-flags";
import { type LayoutClass, resolveLayoutClass } from "./layout-class";

/**
 * Current width class. useWindowDimensions is already a subscription hook, so
 * this re-renders consumers on rotation and multitasking resize without a
 * provider. With the responsive shell flag off the app stays single-class
 * ("compact") — every screen keeps its phone layout.
 */
export const useLayoutClass = (): LayoutClass => {
  const { width } = useWindowDimensions();
  if (!featureFlags.mobileResponsiveShell) return "compact";
  return resolveLayoutClass(width);
};
