// @vitest-environment happy-dom
// The account menu (12 §4.1) opens the account door of settings.
import { cleanup, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { WorkspaceProvider } from "../lib/workspace-context.js";
import {
  ALICE,
  workspace,
  workspaceData,
} from "../screens/testing/documents.js";
import { renderInRouter } from "../screens/testing/render.js";
import { t } from "../strings/index.js";
import { AccountMenu } from "./account-menu.js";

const auth = vi.hoisted(() => ({ address: undefined as string | undefined }));

vi.mock("@powerhousedao/reactor-browser", async (orig) => ({
  ...(await orig<object>()),
  useRenownAuth: () => ({ address: auth.address, openProfile: () => {} }),
  useTheme: () => ({ theme: "light", isSystem: true, setTheme: () => {} }),
}));

afterEach(() => {
  cleanup();
  auth.address = undefined;
});

async function open(options: { workspace: boolean }) {
  const menu = <AccountMenu trigger={<button>{t("account.menu")}</button>} />;
  renderInRouter(
    options.workspace ? (
      <WorkspaceProvider
        data={workspaceData(workspace({ name: "Acme", slug: "acme" }))}
      >
        {menu}
      </WorkspaceProvider>
    ) : (
      menu
    ),
    "/acme",
  );
  await userEvent.click(
    await screen.findByRole("button", { name: t("account.menu") }),
  );
  return screen.findByRole("menu");
}

const settingsItems = () =>
  (["account.settings", "account.notifications", "account.agents"] as const)
    .map((key) => screen.queryByRole("menuitem", { name: t(key) }))
    .map((item) => item?.getAttribute("href") ?? null);

describe("the account menu", () => {
  it("opens Account settings, Notifications and Your agents of the open workspace", async () => {
    auth.address = ALICE;
    await open({ workspace: true });
    expect(settingsItems()).toEqual([
      "/acme/settings/preferences",
      "/acme/settings/notifications",
      "/acme/settings/my-agents",
    ]);
    expect(
      screen.getByRole("menuitem", { name: t("account.copyAddress") }),
    ).toBeTruthy();
    expect(
      screen.getByRole("menuitem", { name: t("account.signOut") }),
    ).toBeTruthy();
  });

  it("offers no settings without an open workspace, or signed out", async () => {
    auth.address = ALICE;
    await open({ workspace: false });
    expect(settingsItems()).toEqual([null, null, null]);
    cleanup();
    auth.address = undefined;
    await open({ workspace: true });
    expect(settingsItems()).toEqual([null, null, null]);
    expect(
      screen.getByRole("menuitem", { name: t("account.signIn") }),
    ).toBeTruthy();
  });
});
