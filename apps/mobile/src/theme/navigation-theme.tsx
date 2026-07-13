import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider as NavigationThemeProvider,
} from "expo-router";
import { StatusBar } from "expo-status-bar";
import type { ReactNode } from "react";
import { useTheme } from "./theme-provider";

/**
 * Bridges Runsheet tokens into react-navigation so stack/tab chrome (headers,
 * tab bar, screen background) matches the active scheme — no white flashes in
 * dark mode. Also owns the status bar style.
 */
export const NavigationThemeBridge = ({
  children,
}: {
  children: ReactNode;
}) => {
  const { theme } = useTheme();
  const base = theme.scheme === "dark" ? DarkTheme : DefaultTheme;

  return (
    <NavigationThemeProvider
      value={{
        ...base,
        colors: {
          ...base.colors,
          background: theme.colors.background,
          card: theme.colors.surface,
          border: theme.colors.border,
          text: theme.colors.text,
          primary: theme.colors.accentText,
          notification: theme.colors.destructive,
        },
      }}
    >
      <StatusBar style={theme.scheme === "dark" ? "light" : "dark"} />
      {children}
    </NavigationThemeProvider>
  );
};
