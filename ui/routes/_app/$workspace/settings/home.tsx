import { createFileRoute, redirect } from "@tanstack/react-router";

/** The old Home page is part of Account → Devices & home now. */
export const Route = createFileRoute("/_app/$workspace/settings/home")({
  beforeLoad: ({ params }) => {
    throw redirect({ to: "/$workspace/settings/devices", params });
  },
});
