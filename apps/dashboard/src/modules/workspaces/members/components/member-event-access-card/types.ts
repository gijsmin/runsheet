import type { Button } from "@runsheet/ui/components/ui/button";
import type { ComponentProps } from "react";
import type { CompactSelect } from "@/components/drawer/drawer-section";
import type { DrawerRoleOption } from "@/components/drawer/member-drawer-role-card";
import type { WorkspaceMemberDetail } from "@/modules/workspaces/members/api/use-workspace-members";

export type MemberEventAccessMember = WorkspaceMemberDetail;

export type EventAccessEventOption = ComponentProps<
  typeof CompactSelect
>["options"][number];

export type EventAccessRoleOption = DrawerRoleOption;

export type EventAccessButtonClick = ComponentProps<typeof Button>["onClick"];
