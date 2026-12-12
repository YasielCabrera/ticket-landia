import { useDefaultDrivesUrl } from "@powerhousedao/reactor-browser";
import { desktopShell, type DesktopShell } from "../../lib/desktop-backup.js";
import { localSwitchboardOrigin } from "../../lib/first-run.js";
import { useOptionalWorkspace } from "../../lib/workspace-context.js";
import { atLeast, type Role } from "../../lib/workspace.js";

/**
 * Whether Backup & restore is offered: in the desktop app, which has the
 * shell's bridge and a Switchboard on loopback, to an owner of the open
 * workspace.
 */
export function backupOffered(input: {
  shell: DesktopShell | undefined;
  origin: string | undefined;
  role: Role | null;
}): boolean {
  return Boolean(input.shell && input.origin && atLeast(input.role, "owner"));
}

/** Whether this computer offers Backup & restore to the open workspace's role. */
export function useBackupOffered(): boolean {
  const origin = localSwitchboardOrigin(useDefaultDrivesUrl());
  const role = useOptionalWorkspace()?.role ?? null;
  return backupOffered({ shell: desktopShell(), origin, role });
}
