import { StyleSheet, View } from "react-native";
import type { AuthMembership } from "@/auth/auth-provider";
import {
  type ActiveWorkspace,
  toSelectableWorkspaces,
  useActiveWorkspace,
} from "@/features/workspaces/active-workspace-provider";
import { useCachedWorkspaceIds } from "@/features/workspaces/use-cached-workspace-ids";
import { useSyncStatus } from "@/sync/sync-status-store";
import { useTheme } from "@/theme/theme-provider";
import { Icon } from "@/ui/icon";
import { ListRow } from "@/ui/list-row";
import { Section } from "@/ui/section";
import { AppText } from "@/ui/text";

type WorkspaceListProps = {
  onSelected: (workspace: ActiveWorkspace) => void;
  /** Client-side name filter (the selection screen's search field). */
  filter?: string;
};

const eventCountLabel = (count: number): string =>
  `${count} ${count === 1 ? "event" : "events"}`;

/** Rows: active memberships first, removed ("Access removed") last. */
const sortForDisplay = (
  memberships: readonly AuthMembership[],
): AuthMembership[] =>
  [...memberships].sort((a, b) => {
    if (a.status === b.status) return 0;
    return a.status === "REMOVED" ? 1 : -1;
  });

/** Selectable workspace list shared by first-run selection and account switching. */
export const WorkspaceList = ({ onSelected, filter }: WorkspaceListProps) => {
  const { theme } = useTheme();
  const {
    workspace: activeWorkspace,
    memberships,
    setActiveWorkspace,
  } = useActiveWorkspace();
  const { deviceOnline } = useSyncStatus();
  const cachedIds = useCachedWorkspaceIds();

  if (memberships === null) {
    return (
      <AppText color="secondaryText" variant="secondaryBody">
        You're offline, so Runsheet can't check for other workspaces. Reconnect
        to switch workspaces.
      </AppText>
    );
  }

  const term = (filter ?? "").trim().toLowerCase();
  const rows = sortForDisplay(memberships).filter(
    (membership) =>
      term.length === 0 ||
      membership.workspace.name.toLowerCase().includes(term),
  );
  const selectable = new Map(
    toSelectableWorkspaces(memberships).map((workspace) => [
      workspace.id,
      workspace,
    ]),
  );

  if (rows.length === 0) {
    return (
      <View style={styles.empty}>
        <AppText variant="bodyEmphasis">
          {term.length > 0 ? "No workspaces found" : "No workspaces"}
        </AppText>
        <AppText color="secondaryText" style={styles.emptyDetail}>
          {term.length > 0
            ? "No workspaces match this search."
            : "This account does not have access to an active workspace. Ask a workspace manager if this seems wrong."}
        </AppText>
      </View>
    );
  }

  return (
    <Section footer="Offline workspaces show data saved on this device.">
      {rows.map((membership, index) => {
        const workspace = membership.workspace;
        const removed = membership.status === "REMOVED";
        const selected = workspace.id === activeWorkspace?.id;
        const target = selectable.get(workspace.id) ?? null;
        const offline = !deviceOnline && cachedIds.has(workspace.id);
        const trailing = removed ? (
          <AppText color="secondaryText" variant="secondaryBody">
            No access
          </AppText>
        ) : selected ? (
          <Icon color={theme.colors.accentText} name="checkmark" />
        ) : offline ? (
          <View style={styles.offline}>
            <Icon
              color={theme.colors.pendingSync}
              name="cloud-outline"
              size="sm"
            />
            <AppText
              style={{ color: theme.colors.pendingSync }}
              variant="secondaryBody"
            >
              Offline
            </AppText>
          </View>
        ) : undefined;

        return (
          <ListRow
            accessibilityLabel={[
              workspace.name,
              removed
                ? "access removed"
                : eventCountLabel(workspace.eventCount),
              selected ? "selected" : null,
              offline ? "available offline" : null,
            ]
              .filter((part): part is string => part !== null)
              .join(", ")}
            disabled={removed}
            key={membership.id}
            {...(target
              ? {
                  onPress: () => {
                    setActiveWorkspace(target);
                    onSelected(target);
                  },
                }
              : {})}
            {...(trailing ? { right: trailing } : {})}
            separator={index < rows.length - 1}
            subtitle={
              removed ? "Access removed" : eventCountLabel(workspace.eventCount)
            }
            title={workspace.name}
          />
        );
      })}
    </Section>
  );
};

const styles = StyleSheet.create({
  empty: { alignItems: "center", paddingVertical: 32 },
  emptyDetail: { marginTop: 4, textAlign: "center" },
  offline: { alignItems: "center", flexDirection: "row", gap: 5 },
});
