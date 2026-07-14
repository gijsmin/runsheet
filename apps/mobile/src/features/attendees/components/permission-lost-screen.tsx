import { Stack, useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Button } from "@/ui/button";
import { Screen } from "@/ui/screen";
import { AppText } from "@/ui/text";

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
  const router = useRouter();

  return (
    <Screen>
      <Stack.Screen options={{ title }} />
      <View style={styles.body}>
        <AppText
          accessibilityLiveRegion="polite"
          color="secondaryText"
          style={styles.message}
        >
          {message}
        </AppText>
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
