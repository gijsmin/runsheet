import { Stack, useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { useTheme } from "@/theme/theme-provider";
import { Button } from "@/ui/button";
import { Screen } from "@/ui/screen";

type PermissionLostScreenProps = {
  title: string;
  message: string;
  /** Lets the caller bypass an unsaved-changes guard before leaving. */
  onBeforeLeave?: () => void;
};

/**
 * In-place fallback for a pushed screen that lost its subject or permission.
 * Navigating away from inside a render or effect removes screens from a live
 * navigator ("The screen ... was removed") — here leaving is a user action.
 */
export const PermissionLostScreen = ({
  title,
  message,
  onBeforeLeave,
}: PermissionLostScreenProps) => {
  const { theme } = useTheme();
  const router = useRouter();

  return (
    <Screen>
      <Stack.Screen options={{ title }} />
      <View style={styles.body}>
        <Text
          accessibilityLiveRegion="polite"
          style={[styles.message, { color: theme.colors.secondaryText }]}
        >
          {message}
        </Text>
        <Button
          label="Go back"
          onPress={() => {
            onBeforeLeave?.();
            if (router.canGoBack()) {
              router.back();
            } else {
              router.navigate("/attendees");
            }
          }}
          variant="secondary"
        />
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  body: { gap: 16, paddingTop: 60 },
  message: { textAlign: "center" },
});
