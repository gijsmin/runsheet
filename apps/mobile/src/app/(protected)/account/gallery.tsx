import { Stack } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTheme } from "@/theme/theme-provider";
import { Button } from "@/ui/button";
import { Dialog } from "@/ui/dialog";
import { EmptyState, SectionEmptyRow } from "@/ui/empty-state";
import { FormField } from "@/ui/form-field";
import { Icon } from "@/ui/icon";
import { ListRow } from "@/ui/list-row";
import { CONTENT_MAX_WIDTH } from "@/ui/layout/layout-class";
import { Screen } from "@/ui/screen";
import { SearchField } from "@/ui/search-field";
import { Section } from "@/ui/section";
import { SecureField } from "@/ui/secure-field";
import { SegmentedControl } from "@/ui/segmented-control";
import { Status } from "@/ui/status";
import { TextField } from "@/ui/text-field";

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
      <Screen maxContentWidth={CONTENT_MAX_WIDTH.form} scroll>
        <Section title="Buttons">
          <View style={styles.pad}>
            <Button label="Primary" onPress={() => {}} />
            <Button label="Secondary" onPress={() => {}} variant="secondary" />
            <Button
              label="Destructive"
              onPress={() => {}}
              variant="destructive"
            />
            <Button label="Ghost" onPress={() => {}} variant="ghost" />
            <Button label="Loading" loading onPress={() => {}} />
            <Button disabled label="Disabled" onPress={() => {}} />
          </View>
        </Section>

        <Section title="Fields">
          <View style={styles.pad}>
            <FormField label="Text field">
              <TextField
                onChangeText={setText}
                placeholder="Type here"
                value={text}
              />
            </FormField>
            <FormField error="Something is wrong" label="Invalid field">
              <TextField invalid onChangeText={() => {}} value="Oops" />
            </FormField>
            <FormField label="Secure field">
              <SecureField onChangeText={setSecret} value={secret} />
            </FormField>
            <FormField label="Secure field (text toggle)">
              <SecureField
                onChangeText={setSecret}
                toggle="text"
                value={secret}
              />
            </FormField>
            <SearchField onChangeText={setSearch} value={search} />
          </View>
        </Section>

        <Section title="Empty states" bare>
          <EmptyState
            action={{ label: "Add attendee", onPress: () => {} }}
            detail="Add the first attendee to this event."
            icon="list-outline"
            title="No attendees yet"
          />
          <View style={styles.pad} />
          <EmptyState
            icon="checkmark"
            iconAccent
            title="Check your email"
            detail="If an account exists for this address, a reset link has been sent."
          >
            <Button label="Back to sign in" onPress={() => {}} />
          </EmptyState>
        </Section>

        <Section title="Section empty row">
          <SectionEmptyRow label="No items assigned" />
        </Section>

        <Section title="Accent action row">
          <ListRow
            accent
            left={<Icon color={theme.colors.accentText} name="add" />}
            onPress={() => {}}
            right={<Icon name="chevron-forward" size="sm" />}
            title="Add item"
          />
        </Section>

        <Section title="Segmented">
          <View style={styles.pad}>
            <SegmentedControl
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
        </Section>

        <Section title="Rows">
          <ListRow
            left={<Icon name="person-outline" />}
            onPress={() => {}}
            right={<Icon name="chevron-forward" size="sm" />}
            separator
            subtitle="With subtitle and chevron"
            title="Standard row"
          />
          <ListRow selected separator title="Selected row" />
          <ListRow destructive onPress={() => {}} title="Destructive row" />
        </Section>

        <Section title="Status">
          <View style={[styles.pad, styles.statusRow]}>
            <Status kind="success" label="Up to date" />
            <Status kind="pending" label="Changes pending" />
            <Status kind="conflict" label="Conflict" />
            <Status kind="offline" label="Offline" />
          </View>
        </Section>

        <Section title="Dialog">
          <View style={styles.pad}>
            <Button
              label="Open dialog"
              onPress={() => setDialog(true)}
              variant="secondary"
            />
          </View>
        </Section>

        <Text style={{ color: theme.colors.mutedText, textAlign: "center" }}>
          Scheme: {theme.scheme}
        </Text>
      </Screen>

      <Dialog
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
