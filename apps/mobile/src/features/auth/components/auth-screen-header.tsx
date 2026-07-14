import { Image } from "expo-image";
import { StyleSheet, Text } from "react-native";
import Animated from "react-native-reanimated";
import { useTheme } from "@/theme/theme-provider";
import { motion } from "@/ui/motion";

const icon = require("../../../../assets/images/splash-icon.png") as number;

/** Brand header for the public auth screens. */
export const AuthScreenHeader = ({ title }: { title: string }) => {
  const { theme } = useTheme();
  return (
    <Animated.View entering={motion.riseIn} style={styles.container}>
      <Image
        accessibilityLabel="Runsheet"
        contentFit="contain"
        source={icon}
        style={styles.logo}
      />
      <Text
        accessibilityRole="header"
        style={{
          color: theme.colors.text,
          fontSize: theme.fontSize.title,
          fontWeight: "700",
        }}
      >
        {title}
      </Text>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: { alignItems: "center", gap: 16, marginBottom: 32 },
  logo: { borderRadius: 14, height: 56, width: 56 },
});
