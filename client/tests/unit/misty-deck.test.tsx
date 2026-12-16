import { fireEvent, render, screen } from "@testing-library/react";
import { MistyDeck } from "@/features/recruitment/components/candidate/MistyDeck";

jest.mock("framer-motion", () => ({
  ...jest.requireActual("framer-motion"),
  useReducedMotion: () => true,
}));

it("advances immediately in order with reduced motion and keeps focus on the same button", () => {
  render(<MistyDeck />);
  const button = screen.getByRole("button", { name: /currently Dreamer/ });
  button.focus();

  for (const name of ["Explorer", "Tinkerer", "Dreamer"]) {
    fireEvent.click(button);
    expect(screen.getByRole("button", { name: new RegExp("currently " + name) })).toBe(button);
    expect(button).toHaveFocus();
  }
});
