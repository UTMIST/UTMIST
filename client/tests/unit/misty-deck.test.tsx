import { fireEvent, render, screen } from "@testing-library/react";
import { MistyDeck } from "@/features/recruitment/components/candidate/MistyDeck";

it("flips through the cards in order while keeping focus on the same button", () => {
  render(<MistyDeck />);
  const button = screen.getByRole("button", { name: /currently Dreamer/ });
  button.focus();

  for (const name of ["Explorer", "Tinkerer", "Dreamer"]) {
    fireEvent.click(button);
    expect(screen.getByRole("button", { name: new RegExp("currently " + name) })).toBe(button);
    expect(button).toHaveFocus();
  }
});
