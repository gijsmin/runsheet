import { account } from "./account";
import { activity } from "./activity";
import { app } from "./app";
import { attendees } from "./attendees";
import { auth } from "./auth";
import { billing } from "./billing";
import { common } from "./common";
import { email } from "./email";
import { errors } from "./errors";
import { events } from "./events";
import { guestlists } from "./guestlists";
import { items } from "./items";
import { members } from "./members";
import { orders } from "./orders";
import { partners } from "./partners";
import { roles } from "./roles";
import { shell } from "./shell";
import { templates } from "./templates";
import { user } from "./user";
import { workspaceActivity } from "./workspace-activity";
import { workspacePlaceholders } from "./workspace-placeholders";
import { workspaceSettings } from "./workspace-settings";
import { workspaces } from "./workspaces";

export const en = {
  common,
  app,
  user,
  auth,
  workspaces,
  events,
  guestlists,
  items,
  templates,
  attendees,
  activity,
  workspaceActivity,
  members,
  orders,
  partners,
  roles,
  workspacePlaceholders,
  workspaceSettings,
  account,
  shell,
  errors,
  email,
  billing,
} as const;

export type EnDictionary = typeof en;
