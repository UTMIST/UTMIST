import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MistyCmsLogout } from "@/cms/MistyCmsLogout";
import { supabase } from "@/shared/lib/supabase/client";

const mockReplace = jest.fn();
const mockRefresh = jest.fn();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mockReplace, refresh: mockRefresh }),
}));
jest.mock("@/shared/lib/supabase/client", () => ({
  supabase: { auth: { signOut: jest.fn() } },
}));

beforeEach(() => {
  jest.resetAllMocks();
});

it("opens website sign-in only after both website sign-out steps succeed", async () => {
  const browser = userEvent.setup();
  const signOut = jest.mocked(supabase.auth.signOut);
  jest.mocked(fetch).mockResolvedValue({ ok: true, redirected: false } as Response);
  let finishSignOut!: () => void;
  signOut.mockImplementation(() => new Promise((resolve) => {
    finishSignOut = () => resolve({ error: null });
  }));

  render(<MistyCmsLogout />);
  const control = screen.getByRole("button", { name: "Log out" });
  await browser.click(control);
  expect(fetch).toHaveBeenCalledWith("/api/auth/signout", expect.objectContaining({ method: "POST" }));
  expect(signOut).toHaveBeenCalledTimes(1);
  expect(control).toBeDisabled();
  expect(mockReplace).not.toHaveBeenCalled();
  finishSignOut();

  await waitFor(() => expect(mockReplace).toHaveBeenCalledWith("/auth"));
  expect(mockRefresh).toHaveBeenCalledTimes(1);
});

it.each([
  { ok: false, redirected: false },
  { ok: true, redirected: true },
])("keeps the editor in place if website sign-out is not confirmed (%j)", async (response) => {
  jest.mocked(fetch).mockResolvedValue(response as Response);
  render(<MistyCmsLogout />);
  const control = screen.getByRole("button", { name: "Log out" });
  await userEvent.setup().click(control);

  expect(await screen.findByRole("alert")).toHaveTextContent("Could not log out");
  expect(control).toBeEnabled();
  expect(mockReplace).not.toHaveBeenCalled();
  expect(supabase.auth.signOut).not.toHaveBeenCalled();
});
