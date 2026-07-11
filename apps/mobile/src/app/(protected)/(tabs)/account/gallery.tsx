import { Stack } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTheme } from "@/theme/theme-provider";
import { RunsheetButton } from "@/ui/runsheet-button";
import { RunsheetDialog } from "@/ui/runsheet-dialog";
import { RunsheetFormField } from "@/ui/runsheet-form-field";
import { RunsheetIcon } from "@/ui/runsheet-icon";
import { RunsheetListRow } from "@/ui/runsheet-list-row";
import { RunsheetScreen } from "@/ui/runsheet-screen";
import { RunsheetSearchField } from "@/ui/runsheet-search-field";
import { RunsheetSection } from "@/ui/runsheet-section";
import { RunsheetSecureField } from "@/ui/runsheet-secure-field";
import { RunsheetSegmentedControl } from "@/ui/runsheet-segmented-control";
import { RunsheetStatus } from "@/ui/runsheet-status";
import { RunsheetTextField } from "@/ui/runsheet-text-field";

/**
 * Dev-only wrapper gallery: the post-Expo-upgrade compatibility check. Every
 * Runsheet wrapper renders here so a broken upstream API is caught by eye
 * (and by typecheck) in one place. Not reachable in production builds.
 */
// Expo Router requires default exports for route files.
export default function GalleryScreen() {
  const { theme } = useTheme();
  const [text, setText] = useState("");
  const [secret, setSecret] = useState("");
  const [search, setSearch] = useState("");
  const [segment, setSegment] = useState<"one" | "two" | "three">("one");
  const [dialog, setDialog] = useState(false);

  if (!__DEV__) return null;

  return (
    <>
      <Stack.Screen options={{ title: "Gallery" }} />
      <RunsheetScreen scroll>
        <RunsheetSection title="Buttons">
          <View style={styles.pad}>
            <RunsheetButton label="Primary" onPress={() => {}} />
            <RunsheetButton
              label="Secondary"
              onPress={() => {}}
              variant="secondary"
            />
            <RunsheetButton
              label="Destructive"
              onPress={() => {}}
              variant="destructive"
            />
            <RunsheetButton label="Ghost" onPress={() => {}} variant="ghost" />
            <RunsheetButton label="Loading" loading onPress={() => {}} />
            <RunsheetButton disabled label="Disabled" onPress={() => {}} />
          </View>
        </RunsheetSection>

        <RunsheetSection title="Fields">
          <View style={styles.pad}>
            <RunsheetFormField label="Text field">
              <RunsheetTextField
                onChangeText={setText}
                placeholder="Type here"
                value={text}
              />
            </RunsheetFormField>
            <RunsheetFormField error="Something is wrong" label="Invalid field">
              <RunsheetTextField invalid onChangeText={() => {}} value="Oops" />
            </RunsheetFormField>
            <RunsheetFormField label="Secure field">
              <RunsheetSecureField onChangeText={setSecret} value={secret} />
            </RunsheetFormField>
            <RunsheetSearchField onChangeText={setSearch} value={search} />
          </View>
        </RunsheetSection>

        <RunsheetSection title="Segmented">
          <View style={styles.pad}>
            <RunsheetSegmentedControl
              accessibilityLabel="Demo segments"
              onChange={setSegment}
              options={[
                { value: "one", label: "One" },
                { value: "two", label: "Two" },
                { value: "three", label: "Three" },
              ]}
              value={segment}
            />
          </View>
        </RunsheetSection>

        <RunsheetSection title="Rows">
          <RunsheetListRow
            left={<RunsheetIcon name="person-outline" />}
            onPress={() => {}}
            right={<RunsheetIcon name="chevron-forward" size="sm" />}
            separator
            subtitle="With subtitle and chevron"
            title="Standard row"
          />
          <RunsheetListRow selected separator title="Selected row" />
          <RunsheetListRow
            destructive
            onPress={() => {}}
            title="Destructive row"
          />
        </RunsheetSection>

        <RunsheetSection title="Status">
          <View style={[styles.pad, styles.statusRow]}>
            <RunsheetStatus kind="success" label="Up to date" />
            <RunsheetStatus kind="pending" label="Changes pending" />
            <RunsheetStatus kind="conflict" label="Conflict" />
            <RunsheetStatus kind="offline" label="Offline" />
          </View>
        </RunsheetSection>

        <RunsheetSection title="Dialog">
          <View style={styles.pad}>
            <RunsheetButton
              label="Open dialog"
              onPress={() => setDialog(true)}
              variant="secondary"
            />
          </View>
        </RunsheetSection>

        <Text style={{ color: theme.colors.mutedText, textAlign: "center" }}>
          Scheme: {theme.scheme}
        </Text>
      </RunsheetScreen>

      <RunsheetDialog
        actions={[
          { label: "Confirm", onPress: () => setDialog(false) },
          {
            label: "Cancel",
            onPress: () => setDialog(false),
            variant: "secondary",
          },
        ]}
        message="Dialogs stack actions vertically."
        onDismiss={() => setDialog(false)}
        title="Example dialog"
        visible={dialog}
      />
    </>
  );
}

const styles = StyleSheet.create({
  pad: { gap: 10, padding: 16 },
  statusRow: { flexDirection: "row", flexWrap: "wrap", gap: 16 },
});
