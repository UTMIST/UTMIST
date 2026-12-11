import { render } from "@testing-library/react";

const mockFooter = jest.fn();
jest.mock("@/shared/ui/footer", () => ({
  __esModule: true,
  default: (props: unknown) => { mockFooter(props); return null; },
}));

import { SiteFooter } from "@/shared/ui/site-footer";

it("keeps the legacy footer when the web redesign flag is disabled", () => {
  render(<SiteFooter />);
  expect(mockFooter).toHaveBeenLastCalledWith({ variant: "legacy" });
});

it("uses the redesigned footer when the web redesign flag is enabled", () => {
  render(<SiteFooter redesignEnabled />);
  expect(mockFooter).toHaveBeenLastCalledWith({ variant: "redesign" });
});
