import { createFileRoute, redirect } from "@tanstack/react-router";

/** The old Desktop notifications page is Account → Notifications now. */
export const Route = createFileRoute(
  "/_app/$workspace/settings/desktop-notifications",
)({
  beforeLoad: ({ params }) => {
    throw redirect({ to: "/$workspace/settings/notifications", params });
  },
});
