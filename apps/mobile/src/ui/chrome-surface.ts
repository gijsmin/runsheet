/**
 * Decides how navigation chrome (tab bar, action bar) is drawn. Glass is a
 * progressive enhancement layered only on chrome the app owns — content stays
 * opaque. Android never imitates iOS blur (it gets a deliberate opaque Material
 * surface); reduced transparency always forces opaque. Pure so it is tested.
 */
export type ChromeSurface = "glass" | "blur" | "opaque";

export const resolveChromeSurface = (args: {
  platform: "ios" | "android";
  glassChromeEnabled: boolean;
  liquidGlassAvailable: boolean;
  reduceTransparency: boolean;
}): ChromeSurface => {
  if (
    !args.glassChromeEnabled ||
    args.platform !== "ios" ||
    args.reduceTransparency
  ) {
    return "opaque";
  }
  return args.liquidGlassAvailable ? "glass" : "blur";
};
