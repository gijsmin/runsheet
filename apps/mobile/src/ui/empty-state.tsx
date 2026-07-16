import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { useTheme } from "@/theme/theme-provider";
import type { ColorTokens } from "@/theme/tokens";
import { Icon, type IconName } from "./icon";
import { MotionPressable } from "./motion";
import { AppText } from "./text";

type EmptyStateProps = {
  icon: IconName;
  /** Puts the icon on an accentSubtle circle (success/confirmation states). */
  iconAccent?: boolean;
  /** Icon tint; ignored when `iconAccent` (accent text on the circle). */
  iconColor?: keyof ColorTokens;
  title: string;
  detail?: string;
  /** Single accent text action ("Add attendee", "Clear search"). */
  action?: { label: string; onPress: () => void };
  /** Full-width controls below the action slot ("Try again"). */
  children?: ReactNode;
};

/**
 * Centered empty/terminal state: small icon, semibold title, secondary
 * detail, one accent text action. Consumers own vertical placement — the
 * component only lays out its column.
 */
export const EmptyState = ({
  icon,
  iconAccent = false,
  iconColor = "mutedText",
  title,
  detail,
  action,
  children,
}: EmptyStateProps) => {
  const { theme } = useTheme();
  return (
    <View style={styles.container}>
      {iconAccent ? (
        <View
          style={[
            styles.iconCircle,
            { backgroundColor: theme.colors.accentSubtle },
          ]}
        >
          <Icon color={theme.colors.accentText} name={icon} size="lg" />
        </View>
      ) : (
        <Icon color={theme.colors[iconColor]} name={icon} size="lg" />
      )}
      <AppText style={styles.title} variant="bodyEmphasis">
        {title}
      </AppText>
      {detail ? (
        <AppText
          color="secondaryText"
          style={styles.detail}
          variant="secondaryBody"
        >
          {detail}
        </AppText>
      ) : null}
      {action ? (
        <MotionPressable
          accessibilityLabel={action.label}
          accessibilityRole="button"
          onPress={action.onPress}
          style={styles.action}
        >
          <AppText color="accentText" variant="body">
            {action.label}
          </AppText>
        </MotionPressable>
      ) : null}
      {children ? <View style={styles.footer}>{children}</View> : null}
    </View>
  );
};

/** Centered muted placeholder row inside a grouped Section card. */
export const SectionEmptyRow = ({ label }: { label: string }) => {
  const { theme } = useTheme();
  return (
    <View style={[styles.sectionRow, { minHeight: theme.listRowMinHeight }]}>
      <AppText color="secondaryText" variant="secondaryBody">
        {label}
      </AppText>
    </View>
  );
};

const styles = StyleSheet.create({
  action: {
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
    minHeight: 44,
    paddingHorizontal: 16,
  },
  container: { alignItems: "center", paddingHorizontal: 32 },
  detail: { marginTop: 6, textAlign: "center" },
  footer: { alignSelf: "stretch", marginTop: 20 },
  iconCircle: {
    alignItems: "center",
    borderRadius: 999,
    height: 64,
    justifyContent: "center",
    width: 64,
  },
  sectionRow: { alignItems: "center", justifyContent: "center" },
  title: { marginTop: 14, textAlign: "center" },
});
