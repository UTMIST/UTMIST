import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import MistyAccountCard from "@/features/members/components/profile/MistyAccountCard";

afterEach(() => {
  jest.mocked(fetch).mockReset();
  jest.restoreAllMocks();
});

it("submits the correct challenge, lets the user retry a code, and unlinks on request", async () => {
  const browser = userEvent.setup();
  const request = jest.mocked(fetch);
  request
    .mockResolvedValueOnce({ ok: true, json: async () => ({ linked: false, status: "unlinked" }) } as Response)
    .mockResolvedValueOnce({ ok: true, json: async () => ({ challengeId: "challenge" }) } as Response)
    .mockResolvedValueOnce({ ok: false, json: async () => ({ error: "Invalid or expired code" }) } as Response)
    .mockResolvedValueOnce({ ok: true, json: async () => ({ linked: true, status: "active" }) } as Response)
    .mockResolvedValueOnce({ ok: true } as Response);
  jest.spyOn(window, "confirm").mockReturnValue(true);
  render(<MistyAccountCard />);

  await browser.type(await screen.findByLabelText("Misty email address"), "member@example.com");
  await browser.click(screen.getByRole("button", { name: "Link Misty account" }));
  const input = await screen.findByLabelText("Six-digit code");
  expect(input).toHaveFocus();

  await browser.type(input, "000000");
  await browser.click(screen.getByRole("button", { name: "Verify and link" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Invalid or expired code");
  expect(input).toHaveValue("");

  await browser.type(input, "004321");
  expect(input).toHaveValue("004321");
  await browser.click(screen.getByRole("button", { name: "Verify and link" }));
  expect(request).toHaveBeenNthCalledWith(4, "/api/auth/misty", expect.objectContaining({
    method: "POST",
    body: JSON.stringify({ action: "confirm", challengeId: "challenge", code: "004321" }),
  }));
  expect(await screen.findByRole("status")).toHaveTextContent("UTMIST membership verified.");

  await browser.click(screen.getByRole("button", { name: "Unlink Misty account" }));
  expect(request).toHaveBeenNthCalledWith(5, "/api/auth/misty", expect.objectContaining({
    method: "POST",
    body: JSON.stringify({ action: "unlink" }),
  }));
  expect(await screen.findByLabelText("Misty email address")).toBeVisible();
}, 15_000);
