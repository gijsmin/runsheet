import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";

type AccessibilitySettings = {
  reduceMotion: boolean;
  reduceTransparency: boolean;
};

/**
 * Live reduce-motion / reduce-transparency settings. Chrome uses these to drop
 * to opaque surfaces and disable transitions immediately when the user toggles
 * the OS setting — not just on next mount.
 */
export const useAccessibilitySettings = (): AccessibilitySettings => {
  const [settings, setSettings] = useState<AccessibilitySettings>({
    reduceMotion: false,
    reduceTransparency: false,
  });

  useEffect(() => {
    let active = true;
    const apply = (key: keyof AccessibilitySettings) => (value: boolean) => {
      if (active) setSettings((prev) => ({ ...prev, [key]: value }));
    };

    void AccessibilityInfo.isReduceMotionEnabled().then(apply("reduceMotion"));
    void AccessibilityInfo.isReduceTransparencyEnabled().then(
      apply("reduceTransparency"),
    );
    const motion = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      apply("reduceMotion"),
    );
    const transparency = AccessibilityInfo.addEventListener(
      "reduceTransparencyChanged",
      apply("reduceTransparency"),
    );

    return () => {
      active = false;
      motion.remove();
      transparency.remove();
    };
  }, []);

  return settings;
};
