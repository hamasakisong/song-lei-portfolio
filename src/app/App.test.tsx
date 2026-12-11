import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { App } from "./App";

it("renders the portfolio positioning on the homepage", () => {
  render(<MemoryRouter initialEntries={["/"]}><App /></MemoryRouter>);
  expect(screen.getByRole("heading", {
    name: "梳理复杂业务， 设计可落地的产品。",
  })).toBeInTheDocument();
});
