import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import MistyAccountCard from "@/features/members/components/profile/MistyAccountCard";

afterEach(() => {
  jest.mocked(fetch).mockReset();
  jest.restoreAllMocks();
});

it("submits the correct challenge and lets the user retry a code", async () => {
  const browser = userEvent.setup();
  const request = jest.mocked(fetch);
  request
    .mockResolvedValueOnce({ ok: true, json: async () => ({ linked: false, status: "unlinked" }) } as Response)
    .mockResolvedValueOnce({ ok: true, json: async () => ({ challengeId: "challenge" }) } as Response)
    .mockResolvedValueOnce({ ok: false, json: async () => ({ error: "Invalid or expired code" }) } as Response)
    .mockResolvedValueOnce({ ok: true, json: async () => ({
      linked: true, status: "active", canEditWebsite: true,
    }) } as Response);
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
  expect(screen.getByRole("link", { name: "Edit website" })).toHaveAttribute("href", "/cms");
}, 15_000);

it("can submit the first code after requesting a second one", async () => {
  const browser = userEvent.setup();
  const request = jest.mocked(fetch);
  request
    .mockResolvedValueOnce({ ok: true, json: async () => ({ linked: false, status: "unlinked" }) } as Response)
    .mockResolvedValueOnce({ ok: true, json: async () => ({ challengeId: "original" }) } as Response)
    .mockResolvedValueOnce({ ok: true, json: async () => ({ challengeId: "resend" }) } as Response)
    .mockResolvedValueOnce({ ok: true, json: async () => ({ linked: true, status: "active" }) } as Response);
  render(<MistyAccountCard />);

  await browser.type(await screen.findByLabelText("Misty email address"), "member@example.com");
  await browser.click(screen.getByRole("button", { name: "Link Misty account" }));
  await browser.click(await screen.findByRole("button", { name: "Request a new code" }));
  expect(screen.getByLabelText("Misty email address")).toHaveValue("member@example.com");
  await browser.click(screen.getByRole("button", { name: "Send a new code" }));
  await browser.selectOptions(await screen.findByRole("combobox", { name: "Code request" }), "original");
  await browser.type(screen.getByLabelText("Six-digit code"), "004321");
  await browser.click(screen.getByRole("button", { name: "Verify and link" }));

  expect(request).toHaveBeenNthCalledWith(4, "/api/auth/misty", expect.objectContaining({
    body: JSON.stringify({ action: "confirm", challengeId: "original", code: "004321" }),
  }));
  expect(await screen.findByRole("status")).toHaveTextContent("UTMIST membership verified.");
  expect(screen.queryByRole("link", { name: "Edit website" })).not.toBeInTheDocument();
}, 15_000);

it("only unlinks after dialog confirmation and allows a retry if the request fails", async () => {
  const browser = userEvent.setup();
  const request = jest.mocked(fetch);
  request
    .mockResolvedValueOnce({ ok: true, json: async () => ({
      linked: true, status: "active", canEditWebsite: true,
    }) } as Response)
    .mockResolvedValueOnce({ ok: false, json: async () => ({ error: "Unlink failed" }) } as Response)
    .mockResolvedValueOnce({ ok: true } as Response);
  render(<MistyAccountCard />);

  const trigger = await screen.findByRole("button", { name: "Unlink Misty account" });
  expect(screen.getByRole("link", { name: "Edit website" })).toHaveAttribute("href", "/cms");
  const dialog = screen.getByRole<HTMLDialogElement>("dialog", { hidden: true });
  // JSDOM lacks the native dialog methods.
  dialog.showModal = () => { dialog.open = true; };
  dialog.close = () => { dialog.open = false; };

  await browser.click(trigger);
  expect(screen.getByRole("dialog", { name: "Unlink Misty account?" })).toBeVisible();
  await browser.click(screen.getByRole("button", { name: "Cancel" }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(request).toHaveBeenCalledTimes(1);

  await browser.click(trigger);
  await browser.click(screen.getByRole("button", { name: "Unlink account" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Unlink failed");
  expect(dialog).toBeVisible();

  await browser.click(screen.getByRole("button", { name: "Unlink account" }));
  expect(request).toHaveBeenNthCalledWith(3, "/api/auth/misty", expect.objectContaining({
    method: "POST",
    body: JSON.stringify({ action: "unlink" }),
  }));
  expect(await screen.findByLabelText("Misty email address")).toBeVisible();
  expect(screen.queryByRole("link", { name: "Edit website" })).not.toBeInTheDocument();
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
}, 15_000);
