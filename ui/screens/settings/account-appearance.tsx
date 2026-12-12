import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select.js";
import {
  isThemeChoice,
  THEME_CHOICES,
  useThemeChoice,
} from "../../shell/theme-menu.js";
import { t } from "../../strings/index.js";
import { SettingsGroup, SettingsPage, SettingsRow } from "./layout.js";

/** This computer → Appearance (12 §2.4): light, dark or the system's, per device. */
export function AccountAppearance() {
  const [choice, setTheme] = useThemeChoice();
  return (
    <SettingsPage
      title={t("settings.appearance")}
      description={t("settings.appearance.description")}
      scope="device"
    >
      <SettingsGroup title={t("settings.appearance.theme")}>
        <SettingsRow
          label={t("settings.appearance.theme")}
          description={t("settings.appearance.theme.description")}
        >
          <Select
            value={choice}
            onValueChange={(value) => {
              if (isThemeChoice(value)) setTheme(value);
            }}
          >
            <SelectTrigger
              size="sm"
              className="w-full"
              aria-label={t("settings.appearance.theme")}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {THEME_CHOICES.map(([value, Icon, label]) => (
                <SelectItem key={value} value={value}>
                  <Icon aria-hidden />
                  {t(label)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SettingsRow>
      </SettingsGroup>
    </SettingsPage>
  );
}
