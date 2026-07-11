import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import { useColorScheme } from "react-native";
import { KV_KEYS, kv } from "@/lib/kv";
import {
  parseThemePreference,
  resolveScheme,
  type ThemePreference,
} from "./theme-preference";
import { themeForScheme, type ThemeTokens } from "./tokens";

type ThemeContextValue = {
  theme: ThemeTokens;
  preference: ThemePreference;
  setPreference: (preference: ThemePreference) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  // Synchronous kv read — the first frame already renders the right scheme.
  const [preference, setPreferenceState] = useState<ThemePreference>(() =>
    parseThemePreference(kv.get(KV_KEYS.themePreference)),
  );
  // useColorScheme subscribes to OS appearance changes. Anything other than
  // an explicit light/dark answer is treated as unknown.
  const reportedScheme = useColorScheme();
  const systemScheme =
    reportedScheme === "dark" || reportedScheme === "light"
      ? reportedScheme
      : null;

  const setPreference = useCallback((next: ThemePreference) => {
    kv.set(KV_KEYS.themePreference, next);
    setPreferenceState(next);
  }, []);

  const scheme = resolveScheme(preference, systemScheme);
  const value = useMemo(
    () => ({ theme: themeForScheme(scheme), preference, setPreference }),
    [scheme, preference, setPreference],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextValue => {
  const value = useContext(ThemeContext);
  if (!value) throw new Error("useTheme must be used inside ThemeProvider");
  return value;
};
