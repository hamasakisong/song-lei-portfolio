import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AboutPage } from "./AboutPage";

it("presents a concise B2B product-manager profile without private contact details", () => {
  render(<MemoryRouter><AboutPage /></MemoryRouter>);

  expect(screen.getByRole("heading", { name: "关于宋磊" })).toBeInTheDocument();
  expect(screen.getByRole("group", { name: "核心能力" })).toHaveTextContent("复杂业务流程梳理");
  expect(screen.getByRole("group", { name: "核心能力" })).toHaveTextContent("AI 产品实践");
  expect(screen.getByText("PMP 项目管理认证 · 太原理工大学 · 计算机科学与技术本科")).toBeInTheDocument();
  expect(screen.queryByText(/186-1176-0790/)).not.toBeInTheDocument();
  expect(screen.queryByRole("link", { name: /下载简历/ })).not.toBeInTheDocument();
  const pause = screen.getByRole("button", { name: "暂停滚动" });
  fireEvent.click(pause);
  expect(screen.getByRole("button", { name: "继续滚动" })).toHaveAttribute("aria-pressed", "true");
  expect(screen.getAllByRole("listitem")).toHaveLength(13);
});
