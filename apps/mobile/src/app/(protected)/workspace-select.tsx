import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useAuth } from "@/auth/auth-provider";
import { WorkspaceList } from "@/features/workspaces/components/workspace-list";
import { CONTENT_MAX_WIDTH } from "@/ui/layout/layout-class";
import { Screen } from "@/ui/screen";
import { ScreenHeader } from "@/ui/screen-header";
import { SearchField } from "@/ui/search-field";
import { AppText } from "@/ui/text";

// Expo Router requires default exports for route files.
export default function WorkspaceSelectScreen() {
  const router = useRouter();
  const { logout } = useAuth();
  const [search, setSearch] = useState("");

  return (
    <Screen
      edges={["top", "left", "right"]}
      maxContentWidth={CONTENT_MAX_WIDTH.form}
      scroll
    >
      <ScreenHeader
        leading={{ label: "Log out", onPress: () => void logout() }}
      />
      <View style={styles.header}>
        <AppText accessibilityRole="header" variant="largeTitle">
          Choose a workspace
        </AppText>
        <AppText color="secondaryText" style={styles.subtitle}>
          Select where you want to work.
        </AppText>
      </View>
      <View style={styles.search}>
        <SearchField
          accessibilityLabel="Search workspaces"
          background="surface"
          onChangeText={setSearch}
          placeholder="Search workspaces"
          value={search}
        />
      </View>
      <WorkspaceList
        filter={search}
        onSelected={() => router.replace("/attendees")}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { marginBottom: 16, marginTop: 4 },
  search: { marginBottom: 16 },
  subtitle: { marginTop: 4 },
});
