import { useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CommitInput } from "../../components/commit-input.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select.js";
import type { IndexApi } from "../../lib/index-api.js";
import { useIndexApi } from "../../lib/use-index-api.js";
import { useWorkspace } from "../../lib/workspace-context.js";
import {
  isLastOwner,
  type Role,
  type WorkspaceDocument,
} from "../../lib/workspace.js";
import { t } from "../../strings/index.js";
import { useInboxApi, type InboxApi } from "../inbox/api.js";
import {
  SettingsGroup,
  SettingsPage,
  SettingsRow,
  useSaveState,
} from "./layout.js";
import { LeaveWorkspaceGroup } from "./workspace-exit.js";

type Choice = "default" | "always" | "never";
const toChoice = (value: boolean | null | undefined): Choice =>
  value === true ? "always" : value === false ? "never" : "default";
const fromChoice = (choice: Choice) =>
  choice === "always" ? true : choice === "never" ? false : null;

export function WorkspaceProfileRoute() {
  const { workspace, role, roleFor, me } = useWorkspace();
  const navigate = useNavigate();
  return (
    <WorkspaceProfile
      workspace={workspace}
      role={role}
      me={me}
      lastOwner={isLastOwner(workspace.state.global.members, roleFor, me)}
      index={useIndexApi()}
      inbox={useInboxApi()}
      onGone={() => void navigate({ to: "/" })}
    />
  );
}

/**
 * Whether the workspace's owner answers: one `inboxCount` call, repeated when
 * the browser comes back online. An owner that is down, or no Switchboard at
 * all, reads as unreachable.
 */
export function useOwnerReachable(
  api: InboxApi | undefined,
  workspaceId: string,
): boolean {
  const [reachable, setReachable] = useState(true);
  useEffect(() => {
    if (!api) return;
    let current = true;
    const probe = () => {
      void api.count(workspaceId).then(
        () => current && setReachable(true),
        () => current && setReachable(false),
      );
    };
    const down = () => setReachable(false);
    probe();
    window.addEventListener("online", probe);
    window.addEventListener("offline", down);
    return () => {
      current = false;
      window.removeEventListener("online", probe);
      window.removeEventListener("offline", down);
    };
  }, [api, workspaceId]);
  return !!api && reachable;
}

/**
 * Your profile in a workspace (12 §5.9): the handle there (setHandle on the
 * owner), the member's Auto-watch (11 "Watchers and auto-watch"), which
 * needs the workspace's owner, and leaving the workspace (04 "Leaving a
 * workspace").
 */
export function WorkspaceProfile(props: {
  workspace: WorkspaceDocument;
  role: Role | null;
  me: string | undefined;
  /** The caller is the workspace's only owner. */
  lastOwner?: boolean;
  index: IndexApi | undefined;
  inbox: InboxApi | undefined;
  onGone?: () => void;
}) {
  const { save, state } = useSaveState();
  const workspaceId = props.workspace.header.id;
  const reachable = useOwnerReachable(props.inbox, workspaceId);
  const ws = props.workspace.state.global;
  const own = ws.members.find((m) => m.address.toLowerCase() === props.me);
  const { index, inbox } = props;
  return (
    <SettingsPage
      title={t("settings.profile.title", { name: ws.name })}
      description={t("settings.profile.description", { name: ws.name })}
      scope="member"
      save={state}
    >
      <SettingsGroup title={t("settings.profile.group")}>
        <SettingsRow
          label={t("settings.profile.handle")}
          description={t("settings.profile.handle.description", {
            name: ws.name,
          })}
          htmlFor="handle"
        >
          <CommitInput
            id="handle"
            value={own?.handle ?? ""}
            disabled={!index}
            maxLength={39}
            onCommit={(handle) =>
              void save(() => index!.setHandle({ workspaceId, handle }))
            }
          />
        </SettingsRow>
      </SettingsGroup>
      <SettingsGroup title={t("settings.profile.notifications")}>
        <SettingsRow
          label={t("settings.notifications.autoWatch")}
          description={
            reachable
              ? t("settings.notifications.autoWatch.description")
              : t("settings.notifications.autoWatch.offline")
          }
        >
          <Select
            disabled={!reachable || !own}
            value={toChoice(own?.autoWatch)}
            onValueChange={(value) =>
              void save(() =>
                inbox!.setAutoWatch(workspaceId, fromChoice(value as Choice)),
              )
            }
          >
            <SelectTrigger aria-label={t("settings.notifications.autoWatch")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="default">
                {t("settings.notifications.autoWatch.default")}
              </SelectItem>
              <SelectItem value="always">
                {t("settings.notifications.autoWatch.always")}
              </SelectItem>
              <SelectItem value="never">
                {t("settings.notifications.autoWatch.never")}
              </SelectItem>
            </SelectContent>
          </Select>
        </SettingsRow>
      </SettingsGroup>
      <LeaveWorkspaceGroup
        api={index}
        workspaceId={workspaceId}
        name={ws.name}
        slug={ws.slug}
        role={props.role}
        lastOwner={props.lastOwner}
        onGone={props.onGone}
      />
    </SettingsPage>
  );
}
