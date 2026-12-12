import { createFileRoute } from "@tanstack/react-router";
import { AccountNotifications } from "../../../../screens/settings/account-notifications.js";
import { workspaceSettingsCrumbs } from "../../../../shell/route-crumbs.js";

export const Route = createFileRoute("/_app/$workspace/settings/notifications")(
  {
    staticData: { breadcrumb: workspaceSettingsCrumbs("notifications") },
    component: AccountNotifications,
  },
);
