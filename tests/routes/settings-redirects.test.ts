// The settings pages that moved in the split into a workspace and an account
// door (12 §5.9) keep their old URLs as redirects, so bookmarks and links in
// old notes still land.
import { isRedirect } from "@tanstack/react-router";

const settings = "../../ui/routes/_app/$workspace/settings";

type BeforeLoad = (context: { params: { workspace: string } }) => unknown;

/** The route file's `beforeLoad`; the path is a variable so tsc leaves the file to ui/routes/tsconfig.json. */
async function beforeLoadOf(file: string): Promise<BeforeLoad> {
  const path = `${settings}/${file}.tsx`;
  const module = (await import(/* @vite-ignore */ path)) as {
    Route: { options: { beforeLoad: BeforeLoad } };
  };
  return module.Route.options.beforeLoad;
}

describe("moved settings pages", () => {
  it.each([
    ["desktop-notifications", "/$workspace/settings/notifications"],
    ["home", "/$workspace/settings/devices"],
  ])("sends %s to its new page", async (file, to) => {
    const beforeLoad = await beforeLoadOf(file);
    let thrown: unknown;
    try {
      beforeLoad({ params: { workspace: "acme" } });
    } catch (error) {
      thrown = error;
    }
    expect(isRedirect(thrown)).toBe(true);
    expect((thrown as { options: unknown }).options).toMatchObject({
      to,
      params: { workspace: "acme" },
    });
  });
});
