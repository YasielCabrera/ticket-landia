import { createFileRoute } from "@tanstack/react-router";
import { AccountAppearance } from "../../../../screens/settings/account-appearance.js";
import { workspaceSettingsCrumbs } from "../../../../shell/route-crumbs.js";

export const Route = createFileRoute("/_app/$workspace/settings/appearance")({
  staticData: { breadcrumb: workspaceSettingsCrumbs("appearance") },
  component: AccountAppearance,
});
