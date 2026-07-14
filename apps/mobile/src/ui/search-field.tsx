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
};

/** Search input with icon and clear action. The input updates immediately; debounce queries, not typing. */
export const SearchField = ({
  value,
  onChangeText,
  placeholder = "Search",
  accessibilityLabel = "Search",
}: SearchFieldProps) => {
  const { theme } = useTheme();
  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.subtleSurface,
          borderColor: theme.colors.border,
          borderRadius: theme.radius.md,
          minHeight: theme.controlHeight.sm,
        },
      ]}
    >
      <Icon color={theme.colors.mutedText} name="search" size="sm" />
      <TextInput
        accessibilityLabel={accessibilityLabel}
        autoCapitalize="none"
        autoCorrect={false}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.colors.mutedText}
        style={[
          styles.input,
          { color: theme.colors.text, fontSize: theme.fontSize.body },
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
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    gap: 8,
    paddingLeft: 12,
  },
  input: { flex: 1, paddingVertical: 8 },
});
