import { BottomTabBarHeightContext } from "expo-router/build/react-navigation/bottom-tabs";
import { useContext } from "react";

/**
 * Height of the tab bar this screen sits above, or null when there isn't one.
 *
 * expo-router vendors react-navigation's bottom tabs and does not re-export this
 * from its public barrel, so the deep path is the only way in — isolated here so
 * exactly one module depends on that internal layout. `useBottomTabBarHeight()`
 * is unusable for the same job: it *throws* outside a tab navigator, and shared
 * chrome has to work on both sides of that boundary.
 */
export const useTabBarHeight = (): number | null =>
  useContext(BottomTabBarHeightContext) ?? null;
