import { StyleSheet, TextInput, View } from "react-native";
import Animated from "react-native-reanimated";
import { useTheme } from "@/theme/theme-provider";
import { Icon } from "./icon";
import { IconButton } from "./icon-button";
import { motion } from "./motion";

type SearchFieldProps = {
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  accessibilityLabel?: string;
  /** "surface" (white) for fields sitting on the grouped background (sheets). */
  background?: "subtle" | "surface";
};

/** Search input with icon and clear action. The input updates immediately; debounce queries, not typing. */
export const SearchField = ({
  value,
  onChangeText,
  placeholder = "Search",
  accessibilityLabel = "Search",
  background = "subtle",
}: SearchFieldProps) => {
  const { theme } = useTheme();
  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor:
            background === "surface"
              ? theme.colors.surface
              : theme.colors.subtleSurface,
          borderRadius: theme.radius.lg,
          minHeight: theme.controlHeight.md,
        },
      ]}
    >
      <Icon color={theme.colors.mutedText} name="search" size="md" />
      <TextInput
        accessibilityLabel={accessibilityLabel}
        autoCapitalize="none"
        autoCorrect={false}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.colors.mutedText}
        style={[
          styles.input,
          { color: theme.colors.text, fontSize: theme.fontSize.heading },
        ]}
        value={value}
      />
      {value.length > 0 ? (
        <Animated.View entering={motion.zoomIn} exiting={motion.zoomOut}>
          <IconButton
            accessibilityLabel="Clear search"
            icon="close-circle"
            onPress={() => onChangeText("")}
          />
        </Animated.View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    paddingLeft: 12,
  },
  input: { flex: 1, paddingVertical: 8 },
});
