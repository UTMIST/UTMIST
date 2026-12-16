import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NativeSelect } from "@/shared/ui";

it("uses the native label, option values, and form submission behavior", async () => {
  const user = userEvent.setup();
  const submitted = jest.fn();
  render(
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submitted(new FormData(event.currentTarget).get("department"));
      }}
    >
      <label>
        Department
        <NativeSelect name="department" defaultValue="">
          <option value="">Any department</option>
          <optgroup label="Departments">
            <option value="academics">Academics</option>
            <option value="engineering" disabled>Engineering</option>
          </optgroup>
        </NativeSelect>
      </label>
      <button type="submit">Apply</button>
    </form>,
  );

  const select = screen.getByRole("combobox", { name: "Department" });
  expect(select).toHaveValue("");
  await user.selectOptions(select, "engineering");
  expect(select).toHaveValue("");

  await user.selectOptions(select, "academics");
  await user.click(screen.getByRole("button", { name: "Apply" }));
  expect(submitted).toHaveBeenCalledWith("academics");
});
