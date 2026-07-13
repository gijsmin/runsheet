import { StyleSheet, Text, View } from "react-native";
import {
  type ActiveWorkspace,
  toSelectableWorkspaces,
  useActiveWorkspace,
} from "@/features/workspaces/active-workspace-provider";
import { useTheme } from "@/theme/theme-provider";
import { RunsheetIcon } from "@/ui/runsheet-icon";
import { RunsheetListRow } from "@/ui/runsheet-list-row";
import { RunsheetSection } from "@/ui/runsheet-section";

type WorkspaceListProps = {
  onSelected: (workspace: ActiveWorkspace) => void;
};

/** Selectable workspace list shared by first-run selection and account switching. */
export const WorkspaceList = ({ onSelected }: WorkspaceListProps) => {
  const { theme } = useTheme();
  const {
    workspace: activeWorkspace,
    memberships,
    setActiveWorkspace,
  } = useActiveWorkspace();
  const workspaces = memberships ? toSelectableWorkspaces(memberships) : null;

  if (workspaces === null) {
    return (
      <Text style={{ color: theme.colors.secondaryText }}>
        Workspaces are unavailable while offline.
      </Text>
    );
  }

  if (workspaces.length === 0) {
    return (
      <View style={styles.empty}>
        <Text
          style={{
            color: theme.colors.text,
            fontSize: theme.fontSize.body,
            fontWeight: "600",
          }}
        >
          No workspaces
        </Text>
        <Text style={{ color: theme.colors.secondaryText, marginTop: 4 }}>
          This account has no active workspace memberships.
        </Text>
      </View>
    );
  }

  return (
    <RunsheetSection>
      {workspaces.map((workspace, index) => {
        const selected = workspace.id === activeWorkspace?.id;
        return (
          <RunsheetListRow
            key={workspace.id}
            onPress={() => {
              setActiveWorkspace(workspace);
              onSelected(workspace);
            }}
            right={
              selected ? (
                <RunsheetIcon
                  color={theme.colors.accentText}
                  name="checkmark"
                />
              ) : undefined
            }
            selected={selected}
            separator={index < workspaces.length - 1}
            subtitle={workspace.slug}
            title={workspace.name}
          />
        );
      })}
    </RunsheetSection>
  );
};

const styles = StyleSheet.create({
  empty: { alignItems: "center", paddingVertical: 32 },
});
