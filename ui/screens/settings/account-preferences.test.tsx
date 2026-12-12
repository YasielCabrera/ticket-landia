// @vitest-environment happy-dom
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { toast } from "sonner";
import { afterEach, describe, expect, it, vi } from "vitest";
import { errorSentence } from "../../lib/errors.js";
import { IndexApiError } from "../../lib/index-api.js";
import { t } from "../../strings/index.js";
import { ALICE } from "../testing/documents.js";
import { AccountPreferences } from "./account-preferences.js";

vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));

afterEach(() => {
  cleanup();
  vi.mocked(toast.error).mockClear();
});

function stubClipboard(writeText: () => Promise<void>) {
  const spy = vi.fn(writeText);
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText: spy },
    configurable: true,
  });
  return spy;
}

const copyButton = () =>
  screen.getByRole("button", { name: t("settings.account.wallet.copy") });

/** Whether the copy button shows its check instead of the Copy icon. */
const showsCheck = () =>
  !copyButton()
    .querySelector(".lucide-check")!
    .getAttribute("class")!
    .includes("opacity-0");

function show(rename = vi.fn(() => Promise.resolve())) {
  render(
    <AccountPreferences
      address={ALICE}
      displayName="Alice Liddell"
      preferences={{}}
      preferencesReady
      setPreference={() => Promise.resolve()}
      rename={rename}
    />,
  );
  return rename;
}

describe("Account → Profile", () => {
  it("renames on Enter, refuses an empty name, and shows the wallet address under Advanced", async () => {
    const writeText = stubClipboard(() => Promise.resolve());
    const rename = show();
    const name = screen.getByLabelText(t("settings.account.name"));
    expect(name).toHaveProperty("value", "Alice Liddell");
    await userEvent.clear(name);
    await userEvent.type(name, "{Enter}");
    expect(rename).not.toHaveBeenCalled();
    expect(name).toHaveProperty("value", "Alice Liddell");
    await userEvent.clear(name);
    await userEvent.type(name, "  Alice L. {Enter}");
    expect(rename).toHaveBeenCalledWith("Alice L.");
    expect(await screen.findByText(t("settings.saved"))).toBeTruthy();

    // The handle is per workspace, on Your profile, not here.
    expect(screen.queryByLabelText(t("settings.profile.handle"))).toBeNull();
    expect(screen.getByText("0xa11c…0001")).toBeTruthy();
    expect(
      screen.getByText(t("settings.account.wallet.description")),
    ).toBeTruthy();
    expect(showsCheck()).toBe(false);
    vi.useFakeTimers({ shouldAdvanceTime: true });
    await userEvent.click(copyButton());
    expect(writeText).toHaveBeenCalledWith(ALICE);
    await waitFor(() => expect(showsCheck()).toBe(true));
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(showsCheck()).toBe(false);
    vi.useRealTimers();
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("says so in a toast when the wallet address can't be copied", async () => {
    stubClipboard(() => Promise.reject(new Error("NotAllowedError")));
    show();
    await userEvent.click(copyButton());
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        t("settings.account.wallet.copyFailed"),
      ),
    );
    expect(showsCheck()).toBe(false);
  });

  it("shows a refused rename", async () => {
    show(
      vi.fn(() =>
        Promise.reject(new IndexApiError("DISPLAY_NAME_INVALID", "No")),
      ),
    );
    const name = screen.getByLabelText(t("settings.account.name"));
    await userEvent.type(name, "x{Enter}");
    await waitFor(() =>
      expect(
        screen.getByText(errorSentence("DISPLAY_NAME_INVALID")),
      ).toBeTruthy(),
    );
  });
});
