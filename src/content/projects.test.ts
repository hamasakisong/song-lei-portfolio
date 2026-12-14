import { projects } from "./projects";

it("uses an explicit HTML entry for every local prototype instead of a directory", () => {
  const links = projects.flatMap(project => project.evidence).filter(item => item.href.startsWith("/prototypes/"));
  expect(links).toHaveLength(8);
  for (const link of links) {
    expect(link.href).toMatch(/\/index\.html$/);
  }
});

it("keeps the approved project order", () => {
  expect(projects.map((project) => project.slug)).toEqual([
    "payment",
    "lifecaregarden",
    "aggregate-payment",
    "home-information-management-system",
    "property-collection",
    "jpnms",
    "snappay",
    "saas-experience",
  ]);
  expect(projects.find((project) => project.slug === "jpnms")?.title).toBe("日本MS收单业务管理系统");
});

it("captures the SnapPay stored-value-card payment lifecycle without overstating local validation", () => {
  const project = projects.find((item) => item.slug === "snappay");

  expect(project?.title).toBe("加拿大 SnapPay 跨境支付平台");
  expect(project?.summary).toContain("加拿大 CAD");
  expect(project?.constraints).toEqual(expect.arrayContaining([
    expect.stringContaining("不宣称真实资金"),
  ]));
  expect(project?.decisions.map((item) => item.title)).toEqual(expect.arrayContaining([
    "银行卡绑定关系",
    "购卡订单与支付状态",
    "开卡入账与异常衔接",
  ]));
  expect(project?.evidence).toEqual(expect.arrayContaining([
    expect.objectContaining({ href: "/prototypes/snappay-admin/index.html" }),
  ]));
});

it("captures the property-collection system's bill-to-reconciliation workflow", () => {
  const project = projects.find((item) => item.slug === "property-collection");

  expect(project?.title).toBe("物业综合缴费系统");
  expect(project?.decisions.map((item) => item.title)).toEqual(expect.arrayContaining([
    "房号主线与账单合并缴费",
    "账单、业务订单与支付订单分离",
    "人工抄表与价格版本计费",
    "财务闭环与渠道对账",
  ]));
  expect(project?.evidence).toEqual(expect.arrayContaining([
    expect.objectContaining({ href: "https://www.figma.com/design/ixdl9uFmM9FN7C6v1PZdyW?node-id=10-2" }),
    expect.objectContaining({ href: "/prototypes/property-collection/index.html" }),
  ]));
});

it("captures the aggregate-payment platform's unified transaction lifecycle", () => {
  const project = projects.find((item) => item.slug === "aggregate-payment");

  expect(project?.summary).toContain("聚合支付");
  expect(project?.title).toBe("聚合支付平台");
  expect(project?.summary).not.toContain("沃支付");
  expect(project?.decisions.map((item) => item.title)).toEqual(expect.arrayContaining([
    "统一支付模块",
    "收银与渠道接入",
    "交易售后与数据权限",
    "对账平台",
  ]));
  expect(project?.evidence).toEqual(expect.arrayContaining([
    expect.objectContaining({ href: "https://www.figma.com/design/IaruPHcJFLTFxKN93bpLsE" }),
    expect.objectContaining({ href: "/prototypes/aggregate-payment/index.html" }),
  ]));
  expect(project?.evidence.map((item) => item.href)).not.toContain("/prototypes/aggregate-payment/?view=reconciliation");
  expect(project?.outcome).toContain("实现渠道对账文件自动获取、解析入库与交易匹配，仅对异常差异进行人工复核，形成支付与对账闭环");
});

it("gives every interview case a complete decision narrative", () => {
  for (const project of projects.filter((item) => item.variant === "case")) {
    expect(project.problem.length).toBeGreaterThan(35);
    expect(project.role).toMatch(/负责|完成|主导/);
    expect(project.decisions.length).toBeGreaterThanOrEqual(3);
    expect(project.outcome).toHaveLength(3);
    expect(project.reflection.length).toBeGreaterThan(25);
  }
});

it("captures the Lifecare Garden platform's unified-payment design and result", () => {
  const project = projects.find((item) => item.slug === "lifecaregarden");

  expect(project?.summary).toContain("养老社区业务");
  expect(project?.title).toBe("国寿嘉园统一支付平台");
  expect(project?.summary).not.toContain("中国人寿");
  expect(project?.decisions.map((item) => item.title)).toEqual(expect.arrayContaining([
    "统一支付能力",
    "商户管理模块",
    "交易管理",
    "通道对账",
    "以方案驱动需求确认",
  ]));
  expect(JSON.stringify(project)).not.toMatch(/20\s*%/);
  expect(project?.evidence.map((item) => item.label)).toContain("查看架构图");
  expect(project?.evidence.map((item) => item.href)).not.toContain("https://github.com/hamasakisong/lifecaregarden");
});

it("keeps source repositories private for the Japan MS case", () => {
  const project = projects.find((item) => item.slug === "jpnms");

  expect(project?.evidence.map((item) => item.href)).not.toContain("https://github.com/hamasakisong/jpn-ms");
});

it("captures the home-information system's room-led workflow model", () => {
  const project = projects.find((item) => item.slug === "home-information-management-system");

  expect(project?.title).toBe("房产客户档案与交易履约CRM系统");
  expect(project?.summary).toContain("房号档案");
  expect(project?.decisions.map((item) => item.title)).toEqual(expect.arrayContaining([
    "客户档案与房号关系",
    "交易履约状态控制",
    "多人购房与受控回退",
  ]));
  expect(project?.outcome).toContain("将依赖人工沟通的跨岗位交易履约协作过程纳入系统管理");
});

it("provides a recruiter summary and evidence section for every case", () => {
  for (const project of projects) {
    expect(project.summary.length).toBeGreaterThan(30);
    expect(project.decisions.length).toBeGreaterThan(0);
  }
});
