# 四套实际前端离线演示

## 来源

| 演示入口 | 界面源码来源 |
|---|---|
| `/prototypes/saas-suite/index.html` | `F:/saaSManagement/suite-app/frontend` |
| `/prototypes/property-collection/index.html` | `F:/PropertyCollectionSystem/web` |
| `/prototypes/home-information-management/index.html` | `F:/HomeInformationManagementSystem/frontend` |
| `/prototypes/snappay-admin/index.html` | `F:/snappay/frontend` |

原项目源码、依赖文件、数据库和附件目录均未修改。构建脚本将源界面复制到本仓库忽略的 `tmp/project-demos`，只替换该临时副本的演示启动和数据适配。发布目录包含编译产物，不新增原项目的完整源码。

重新构建：`node scripts/build-project-demos.mjs`。也可指定 `crm`、`saas`、`property`、`snappay`，例如 `node scripts/build-project-demos.mjs crm saas`。需要对应本地项目已安装的前端依赖。

## 已验证的核心流程

- **SaaS**：保留实际岗位差异，管理员不能直接执行交易写操作；在右下角切换“运营”，打开业务订单，模拟支付成功后申请全额退款，可退金额变为零。管理员菜单加载检查发现的实时清分汇总字段缺失已修正。
- **物业**：选择 `01栋 101`，勾选物业费 420 元与水费 38.20 元，合并为 458.20 元的订单；选择现金、实收 500 元后找零 41.80 元，两张账单分别核销，不可重复收款。
- **房产 CRM**：进入“资料与协议”，打开 `01栋 201`，填写办理时间并保存协议签订记录；保留房号主线、状态、角色工作台及实际 React 组件。
- **SnapPay**：打开 `ORDER-DEMO-2`，填写处理原因并恢复开卡入账；原支付金额仍为 50 CAD，恢复后新增一条入账记录，重复恢复不重复入账。绑定记录、购卡订单、储值卡及余额流水分别展示。

## 验证与边界

- 浏览器已验证上述流程；四套入口加载正常。
- 四套入口分别在实际生效的 390、768、1280、1440 像素宽度下检查，均未发现页面级横向溢出。表格内滚动不等同页面溢出。
- 当前工作区 40 项测试通过，包括新增的 8 项演示状态与金额约束测试；个人网页生产构建通过。
- 临时复制的其他项目测试不属于本仓库测试集，已在 Vitest 中排除 `tmp/**`。
- 数据全部虚构，仅在当前标签页内存中变化，刷新即可重置。不发送真实后端或支付请求，发布入口的 CSP 同时禁止外部连接。
- 这不是四套后端系统的公开部署。未适配的写操作明确拒绝；部分后台配置、账务及结算列表仅作空状态或只读展示。未声称完成全部业务流程、读屏或无障碍认证。
- 物业 Figma 入口指向已在浏览器确认的当前版本 P01—P21 页面（`node-id=10-2`）。其他 Figma 画布因工具额度及未登录访问限制未改动，不能认定已与实际前端完成视觉同步。
