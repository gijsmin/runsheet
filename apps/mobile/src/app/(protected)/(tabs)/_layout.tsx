import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";

// Expo Router requires default exports for route files.
export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }}>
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
