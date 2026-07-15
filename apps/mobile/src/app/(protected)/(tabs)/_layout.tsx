import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { useTheme } from "@/theme/theme-provider";
import { TabBarBackground } from "@/ui/tab-bar-background";
import { useChromeSurface } from "@/ui/use-chrome-surface";

// Expo Router requires default exports for route files.
export default function TabsLayout() {
  const { theme } = useTheme();
  // When the resolved surface is translucent, hand the bar our glass/blur
  // background and clear its own fill so the material shows through. Opaque
  // (flag off, Android, reduced transparency) keeps the default bar untouched.
  const translucent = useChromeSurface() !== "opaque";
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.colors.accentText,
        tabBarInactiveTintColor: theme.colors.mutedText,
        ...(translucent
          ? {
              tabBarBackground: () => <TabBarBackground />,
              tabBarStyle: {
                backgroundColor: "transparent",
                borderTopColor: theme.colors.border,
              },
            }
          : {}),
      }}
    >
      <Tabs.Screen
        name="attendees"
        options={{
          title: "Attendees",
          tabBarIcon: ({ color, size }) => (
            <Ionicons color={color} name="people" size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: "Account",
          tabBarIcon: ({ color, size }) => (
            <Ionicons color={color} name="person-circle" size={size} />
          ),
        }}
      />
    </Tabs>
  );
}
