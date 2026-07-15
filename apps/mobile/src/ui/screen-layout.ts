import type { ViewStyle } from "react-native";

export type ScreenLayoutInput = {
  padded: boolean;
  centered: boolean;
  maxContentWidth: number | undefined;
  screenInset: number;
};

export type ScreenLayout = {
  /** The canvas: owns padding, growth, and vertical centering. */
  canvas: ViewStyle;
  /** The column inside it: owns the width cap. Null when the width is uncapped. */
  column: ViewStyle | null;
};

/**
 * Splits a screen's layout across two nodes on purpose.
 *
 * Growth and vertical centering belong to the scroll canvas; the width cap
 * belongs to a column *inside* it. Flattening `maxWidth` + `width: 100%` +
 * `alignSelf: center` onto the same node that carries `flexGrow: 1` +
 * `justifyContent: center` — which is what a ScrollView's content container
 * ends up being — asks one node to do five jobs at once, and leaves the
 * centered auth layouts at the mercy of how the scroll view resolves it.
 */
export const resolveScreenLayout = (
  input: ScreenLayoutInput,
): ScreenLayout => ({
  canvas: {
    ...(input.padded ? { padding: input.screenInset } : {}),
    // flexGrow (not flex) so content taller than the viewport still scrolls:
    // short phones and landscape must never clip the submit button.
    ...(input.centered
      ? { flexGrow: 1, justifyContent: "center" as const }
      : {}),
  },
  column: input.maxContentWidth
    ? {
        alignSelf: "center",
        maxWidth: input.maxContentWidth,
        width: "100%",
      }
    : null,
});
