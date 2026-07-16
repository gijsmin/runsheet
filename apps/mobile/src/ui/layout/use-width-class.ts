import { Platform, useWindowDimensions } from "react-native";
import { type WidthClass, widthClass } from "./width-class";

/** The window's current width class; re-renders on rotation and resize. */
export const useWidthClass = (): WidthClass =>
  widthClass(useWindowDimensions().width);

/**
 * The attendees split view is a tablet layout: gate on iPad hardware as well
 * as width, so a large iPhone in landscape keeps its push navigation.
 */
export const useSplitView = (): boolean => {
  // Unconditional hook call; the platform gate applies to its result.
  const expanded = useWidthClass() === "expanded";
  return expanded && Platform.OS === "ios" && Platform.isPad;
};
