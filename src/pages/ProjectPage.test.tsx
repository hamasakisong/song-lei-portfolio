import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { App } from "../app/App";

it("renders a project case from its slug", () => {
  render(<MemoryRouter initialEntries={["/projects/payment"]}><App /></MemoryRouter>);
  expect(screen.getByRole("heading", { name: "电子券营销平台" })).toBeInTheDocument();
  expect(screen.queryByText("从业务规则到可交付方案")).not.toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "关键决策与取舍" })).toBeInTheDocument();
  expect(screen.getAllByRole("heading", { name: "活动配置体系设计" })).toHaveLength(1);
  expect(screen.getByText("商户组批量配置")).toBeInTheDocument();
  expect(screen.queryByText(/50\s*%/)).not.toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "查看原型" })).toBeInTheDocument();
  expect(screen.queryByRole("heading", { name: "界面预览" })).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: "查看 Figma 原型" })).toHaveAttribute(
    "href",
    "https://www.figma.com/design/tKmJNmf4myINOLQ4BKAoKy?node-id=6-3",
  );
  expect(screen.getByRole("link", { name: "体验交互原型" })).toHaveAttribute("href", "/prototypes/coupon-admin/index.html");
  expect(screen.getByText("复盘")).toBeInTheDocument();
});

it("renders the friendly 404 for an unknown project", () => {
  render(<MemoryRouter initialEntries={["/projects/not-found"]}><App /></MemoryRouter>);
  expect(screen.getByRole("heading", { name: "这个案例还不存在" })).toBeInTheDocument();
});
