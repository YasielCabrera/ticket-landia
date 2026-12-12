import { useState } from "react";
import { Switch } from "../../components/ui/switch.js";
import { useAccountPreferences } from "../../lib/account.js";
import { AppLink, paths } from "../../lib/links.js";
import { useOptionalWorkspace } from "../../lib/workspace-context.js";
import { t } from "../../strings/index.js";
import { NOTIFICATION_TYPE_KEYS } from "../inbox/types.js";
import {
  askPermission,
  DEFAULT_TYPES,
  deviceEnabled,
  nativeNotifications,
  permission,
  setDeviceEnabled,
} from "../inbox/desktop.js";
import type { NotificationType } from "../inbox/api.js";
import { SettingsGroup, SettingsPage, SettingsRow } from "./layout.js";

/**
 * Account → Notifications (11 "Desktop notifications"): this computer's
 * switch, the per-type toggles that follow the account, and where each
 * workspace's auto-watch is.
 */
export function AccountNotifications() {
  const { preferences, set } = useAccountPreferences();
  const workspace = useOptionalWorkspace();
  const [on, setOn] = useState(deviceEnabled());
  const [perm, setPerm] = useState(permission());
  const chosen = (preferences["notifications.desktop.types"] as
    | NotificationType[]
    | undefined) ?? [...DEFAULT_TYPES];
  const turn = async (next: boolean) => {
    if (!next) {
      setDeviceEnabled(false);
      setOn(false);
      return;
    }
    const result = perm === "granted" ? "granted" : await askPermission();
    setPerm(result);
    setDeviceEnabled(result === "granted");
    setOn(result === "granted");
  };
  return (
    <SettingsPage
      title={t("settings.notifications")}
      description={t("settings.notifications.description")}
      scope="account"
    >
      <SettingsGroup title={t("settings.desktop.device.title")} scope="device">
        <SettingsRow
          label={t("settings.desktop.device")}
          description={t(
            nativeNotifications()
              ? "settings.desktop.device.descriptionApp"
              : "settings.desktop.device.description",
          )}
        >
          <Switch
            aria-label={t("settings.desktop.device")}
            checked={on && perm === "granted"}
            disabled={perm === "denied" || perm === "unsupported"}
            onCheckedChange={(next) => void turn(next)}
          />
        </SettingsRow>
        {perm === "denied" && (
          <p role="note" className="text-sm text-muted-foreground">
            {t("settings.desktop.blocked")}
          </p>
        )}
        {perm === "unsupported" && (
          <p role="note" className="text-sm text-muted-foreground">
            {t("settings.desktop.unsupported")}
          </p>
        )}
      </SettingsGroup>
      <SettingsGroup
        title={t("settings.desktop.types")}
        description={t("settings.desktop.types.description")}
      >
        {NOTIFICATION_TYPE_KEYS.map((type) => (
          <SettingsRow key={type} label={t(`notification.type.${type}`)}>
            <Switch
              aria-label={t(`notification.type.${type}`)}
              checked={chosen.includes(type)}
              onCheckedChange={(next) =>
                void set(
                  "notifications.desktop.types",
                  next ? [...chosen, type] : chosen.filter((x) => x !== type),
                )
              }
            />
          </SettingsRow>
        ))}
      </SettingsGroup>
      {workspace && (
        <p className="text-xs text-muted-foreground">
          {t("settings.notifications.autoWatch.elsewhere")}{" "}
          <AppLink
            href={paths.workspaceSettings(workspace.slug, "profile")}
            className="text-foreground underline-offset-4 hover:underline"
          >
            {t("settings.notifications.autoWatch.link", {
              name: workspace.workspace.state.global.name,
            })}
          </AppLink>
        </p>
      )}
    </SettingsPage>
  );
}
