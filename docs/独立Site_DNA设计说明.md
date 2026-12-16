# 机场加速2027 — 独立 Site DNA 设计说明

## 一、设计定位与跨站视觉隔离

- **项目名称**：机场加速2027（AeroPulse 2027）
- **正式域名**：`https://jichangjiasu2027.homes/`
- **设计定位**：现代中文科技评测杂志 + 精密消费决策实验室（*Precision Editorial Lab*）
- **与历史博客视觉差异**：
  - `jichangcc2027.click` 采用深海蓝导航与天蓝高亮体系（`#0F3D6E` / `#38BDF8`）。
  - `tizijiasu2027.top` 采用暖米纸底色搭配铜橘与森林绿衬线排版（`#FAF7F2` / `#C85A17` / `#1B342E`）。
  - **机场加速2027** 彻底避开上述两套视觉指纹，确立**冷灰石板底 + 钴靛蓝（Cobalt Indigo）+ 翡翠薄荷绿（Emerald Mint）**的几何无衬线现代实验室视觉系统。

## 二、核心设计令牌（`src/styles/tokens.css`）

- 画布与卡片：`--ap-canvas: #F6F8FB`、`--ap-canvas-subtle: #EDF1F7`、`--ap-surface: #FFFFFF`
- 文字层级：`--ap-ink: #0F172A`、`--ap-ink-secondary: #334155`、`--ap-ink-muted: #64748B`
- 品牌主色与强调色：`--ap-indigo: #4338CA`、`--ap-indigo-deep: #1E1B4B`、`--ap-mint: #059669`、`--ap-mint-bright: #10B981`
- 语义色：`--ap-amber: #B45309`、`--ap-rose: #BE123C`
- 字体规范：无衬线界面与标题字体栈 + `JetBrains Mono` 等宽 `tabular-nums` 用于榜位序号与单 GB 成本精算数字。

## 三、原创品牌资产与核心组件

- **Logo 与 Favicon**（`public/favicon.svg`、`public/apple-touch-icon.svg`、`src/components/BrandMark.astro`）：原创圆角靛蓝盾底搭配翡翠绿上升脉冲箭头与节点圆点。
- **页头与移动端抽屉**（`src/components/SiteHeader.astro`）：吸顶毛玻璃导航栏、站内检索快捷胶囊、小屏汉堡抽屉菜单。
- **7 板块丰富页脚**（`src/components/SiteFooter.astro`）：品牌定位宣言 + 6 栏主题导航（共 7 个 `data-footer-section` 区块），零 RSS/Sitemap 前台入口、零 Telegram 入口。
- **交互工具组件**：单 GB 四要素成本精算器（`src/components/CostCalculator.astro`）、双品牌并排横向对比器（`src/pages/duibi/index.astro`）、1:1 结构化问答手风琴（`src/components/FaqBlock.astro`）。
