import { Image } from "expo-image";
import { StyleSheet } from "react-native";
import Animated from "react-native-reanimated";
import { motion } from "@/ui/motion";
import { AppText } from "@/ui/text";

const icon = require("../../../../assets/images/splash-icon.png") as number;

/** Brand header for the public auth screens: icon tile, title, subtitle. */
export const AuthScreenHeader = ({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) => {
  return (
    <Animated.View entering={motion.riseIn} style={styles.container}>
      <Image
        accessibilityLabel="Runsheet"
        contentFit="contain"
        source={icon}
        style={styles.logo}
      />
      <AppText accessibilityRole="header" variant="largeTitle">
        {title}
      </AppText>
      {subtitle ? (
        <AppText color="secondaryText" variant="secondaryBody">
          {subtitle}
        </AppText>
      ) : null}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: { alignItems: "center", gap: 10, marginBottom: 28 },
  logo: { borderRadius: 14, height: 56, width: 56 },
});
