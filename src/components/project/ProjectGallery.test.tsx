import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ProjectGallery } from "./ProjectGallery";

it("filters cases by category and supports arrow-key selection", () => {
  render(<MemoryRouter><ProjectGallery /></MemoryRouter>);
  const enterprise = screen.getByRole("radio", { name: "企业应用" });
  fireEvent.click(enterprise);
  expect(enterprise).toHaveAttribute("aria-checked", "true");
  expect(screen.getByRole("link", { name: "查看房产客户档案与交易履约CRM系统案例" })).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "查看电子券营销平台案例" })).not.toBeInTheDocument();
  fireEvent.keyDown(enterprise, { key: "ArrowLeft" });
  expect(screen.getByRole("radio", { name: "支付产品" })).toHaveFocus();
  expect(screen.getByRole("link", { name: "查看电子券营销平台案例" })).toBeInTheDocument();
});
