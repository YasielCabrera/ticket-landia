import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select.js";
import { useAccountPreferences, type Preferences } from "../../lib/account.js";
import { AppLink, paths } from "../../lib/links.js";
import { useOptionalWorkspace } from "../../lib/workspace-context.js";
import { t } from "../../strings/index.js";
import {
  SettingsGroup,
  SettingsPage,
  SettingsRow,
  useSaveState,
} from "./layout.js";

export function AccountPreferencesRoute() {
  const { preferences, set, ready } = useAccountPreferences();
  const slug = useOptionalWorkspace()?.slug;
  return (
    <AccountPreferences
      preferences={preferences}
      preferencesReady={ready}
      setPreference={set}
      appearanceHref={slug && paths.workspaceSettings(slug, "appearance")}
    />
  );
}

/**
 * Account → Preferences (12 §5.9): the preferences that follow the account
 * to every device, which live in the account document.
 */
export function AccountPreferences(props: {
  preferences: Preferences;
  preferencesReady: boolean;
  setPreference: (key: string, value: unknown) => Promise<void>;
  /** This computer's Appearance page, where the theme is. */
  appearanceHref?: string;
}) {
  const { state, save } = useSaveState();
  return (
    <SettingsPage
      title={t("settings.preferences")}
      description={t("settings.account.preferences.description")}
      scope="account"
      save={state}
    >
      <SettingsGroup title={t("settings.account.issues")}>
        <SettingsRow
          label={t("settings.account.openMode")}
          description={t("settings.account.openMode.description")}
        >
          <Select
            disabled={!props.preferencesReady}
            value={props.preferences["issue.openMode"] ?? "panel"}
            onValueChange={(value) =>
              void save(() => props.setPreference("issue.openMode", value))
            }
          >
            <SelectTrigger
              size="sm"
              className="w-full"
              aria-label={t("settings.account.openMode")}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="panel">
                {t("settings.account.openMode.panel")}
              </SelectItem>
              <SelectItem value="page">
                {t("settings.account.openMode.page")}
              </SelectItem>
            </SelectContent>
          </Select>
        </SettingsRow>
        <SettingsRow
          label={t("settings.account.activityOrder")}
          description={t("settings.account.activityOrder.description")}
        >
          <Select
            disabled={!props.preferencesReady}
            value={props.preferences["issue.activityOrder"] ?? "oldest"}
            onValueChange={(value) =>
              void save(() => props.setPreference("issue.activityOrder", value))
            }
          >
            <SelectTrigger
              size="sm"
              className="w-full"
              aria-label={t("settings.account.activityOrder")}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="oldest">
                {t("settings.account.activityOrder.oldest")}
              </SelectItem>
              <SelectItem value="newest">
                {t("settings.account.activityOrder.newest")}
              </SelectItem>
            </SelectContent>
          </Select>
        </SettingsRow>
      </SettingsGroup>
      {props.appearanceHref && (
        <p className="text-xs text-muted-foreground">
          {t("settings.account.preferences.theme")}{" "}
          <AppLink
            href={props.appearanceHref}
            className="text-foreground underline-offset-4 hover:underline"
          >
            {t("settings.appearance")}
          </AppLink>
        </p>
      )}
    </SettingsPage>
  );
}
