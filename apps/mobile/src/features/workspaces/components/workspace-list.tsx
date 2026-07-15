import { StyleSheet, Text, View } from "react-native";
import {
  type ActiveWorkspace,
  toSelectableWorkspaces,
  useActiveWorkspace,
} from "@/features/workspaces/active-workspace-provider";
import { useTheme } from "@/theme/theme-provider";
import { Icon } from "@/ui/icon";
import { ListRow } from "@/ui/list-row";
import { Section } from "@/ui/section";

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
        You're offline, so Runsheet can't check for other workspaces. Reconnect
        to switch workspaces.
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
          This account does not have access to an active workspace. Ask a
          workspace manager if this seems wrong.
        </Text>
      </View>
    );
  }

  return (
    <Section>
      {workspaces.map((workspace, index) => {
        const selected = workspace.id === activeWorkspace?.id;
        return (
          <ListRow
            key={workspace.id}
            onPress={() => {
              setActiveWorkspace(workspace);
              onSelected(workspace);
            }}
            right={
              selected ? (
                <Icon color={theme.colors.accentText} name="checkmark" />
              ) : undefined
            }
            selected={selected}
            separator={index < workspaces.length - 1}
            subtitle={workspace.slug}
            title={workspace.name}
          />
        );
      })}
    </Section>
  );
};

const styles = StyleSheet.create({
  empty: { alignItems: "center", paddingVertical: 32 },
});
