# 排版与响应式规范（design-typography）

> 适用：openOutcry Web 原型（`openoutcry-web/`）
> 版本与生效日期：**v3（2026-11-25 · Signal Grid 深色仪器高可读标尺）**
> 唯一真源：`src/styles/tokens.css`（`--fs-*`、`--lh-*`、`--control-h-*`、`--rail`）与 `src/styles/index.css`（`text-*` 工具类）
> 一句话原则：**字号放不下就改容器或删元素，永远不要缩字。**

---

## 0. 全局硬约束（先读这一段）

**任何可见文字，计算后的 `font-size` 不得低于 `14px`（`--fs-min`）。** 这不是建议，是构建门禁：
`npm run check:type` 会静态扫描源码并启动无头浏览器逐路由、逐文本节点测量，出现 1 处违例即退出码 `1`。

| # | 约束 | 数值 | 由谁保证 |
|---|---|---|---|
| C1 | **全局最小字号**：任何可见文字（含微标签、图表刻度、时间戳、Mermaid 边标签） | **≥ 14px** | `--fs-min` / `--fs-micro` 下限 14px + `check:type` 运行时断言 |
| C2 | **正文与对话类文字** | **≥ 16.5px（1440 桌面 18px）** | `--fs-body`（`clamp(16.5px, 0.16vw + 15.7px, 18.5px)`） |
| C3 | **说明、副行、按钮、表格注释** | **≥ 15px（1440 桌面 16.2px）** | `--fs-sm`（`clamp(15px, 0.14vw + 14.2px, 16.5px)`） |
| C4 | **数据与金额读数** | **≥ 16px（1440 桌面 17px）** | `--fs-data`（`clamp(16px, 0.14vw + 15px, 17.5px)`） |
| C5 | **禁止写死 px 字号**：TSX 里 `text-[12px]`、CSS 里 `font-size: 12px` 一律驳回 | **0 处** | `check:type` 静态扫描（仅 `tokens.css` 的令牌定义允许写 `px`） |
| C6 | **字号只从九个语义类里选**：`text-micro / note / data / body / row / h2 / kpi / h1 / display` | — | 代码评审 + `check:type` 静态扫描 |
| C7 | **空间不够只准调布局或删信息，不准缩字**（含 `@media (max-height)` 矮屏场景） | — | 容器查询（`@container`）+ 密度预算（第 4 节） |
| C8 | **横向溢出 0px，且 200% 缩放不丢内容** | **0px** | `check:type` + `audit:ui`（7 路由 × 5 视口） |

### 背景：为什么从 v2（13px）升级到 v3（14px / 18px）

2026-11-11 的「Signal Grid」深色重构把底色换成墨绿黑 `#070a08`，但同时把字号整体回缩到了 `--fs-body: 14–15px`、`--fs-sm: 13–13.5px`、`--fs-micro: 13px`，导致 1440 桌面下 **96%–98% 的文本节点落在 13–15px 区间**。在深色低反差表面、中文方块字扫读以及投影答辩场景下，这种字号偏小且层级拉不开。v3 重新把桌面正文拉回 **18px**、把全局硬下限从 13px 提到 **14px**，同时通过容器查询与 SVG `viewBox` 协同防止放大后发生裁切。

### 怎么用（给写代码的人）

```tsx
// ❌ 一律不许：写死 px、使用 Tailwind 默认字号类（text-xs / text-sm / text-base），或用 text-[length:var(--fs-*)] 绕路
<span className="text-[12px]">交易日历受控</span>
<p className="text-sm">说明文字</p>

// ✅ 微标签 / 铭牌 / 时间戳（14–15px，1440 下 14.6px）
<span className="font-mono text-micro uppercase tracking-[0.1em]">交易日历受控</span>

// ✅ 说明 / 按钮 / 表单值 / 表格值（15–16.5px，1440 下 16.2px）
<span className="text-note">09:15 研究 · 09:30 起撮合</span>

// ✅ 独立金融数值（16–17.5px，1440 下 17px，等宽数字对齐）
<span className="font-mono text-data tabular-nums">+¥3,762.60</span>

// ✅ 正文 / 对话 / 字段标题（16.5–18.5px，1440 下 18px）
<p className="text-body">选一段时间、一篮子标的、一队 Agent。</p>
```

---

## 1. 九级字号标尺与硬下限表

v3 修正了早期标尺中「`row (21–26px)` 反超 `h2 (20–23px)`」的倒挂问题，保证九级字号在视觉权重上**严格单调递增**。

| 层级 | CSS 变量 | Tailwind 工具类 | 硬下限（390px） | 1440px 实算 | 上限（1920px） | 用在哪 | 不可低于的理由 |
|---|---|---|---|---|---|---|---|
| 微标签 micro | `--fs-micro` | `text-micro` | **14.0px** | **14.6px** | 15.0px | `.label`、`.chip`、`.stamp`、时间戳、图表刻度、Mermaid 边标签 | 深底大写 + 字距降低识别度，14px 是暗底 CJK/拉丁混排的安全底线 |
| 辅助说明 sm | `--fs-sm` | `text-note` | **15.0px** | **16.2px** | 16.5px | 选项名、按钮、页签、KV 键值、表格行、卡片注释、提示条 | 中文 100% 缩放下「不费力扫读」门槛，兼顾按钮与表格清晰度 |
| 数据数值 data | `--fs-data` | `text-data` | **16.0px** | **17.0px** | 17.5px | 盈亏/金额读数、状态卡数字、`run-cell b`（配 `tabular-nums`） | 金融数值需逐位比对，17px 让 `0/8`、`1/7`、`+/-` 在暗底上清晰区分 |
| 正文 body | `--fs-body` | `text-body` | **16.5px** | **18.0px** | 18.5px | 段落、`.deck`、对话正文、输入框（移动端自动跳过 iOS <16px 缩放）、字段标题 | 对齐桌面舒适阅读基准（18px）与移动 ≥16px 门槛 |
| 列表行主名 row | `--fs-row` | `text-row` | **18.0px** | **20.0px** | 21.0px | 台账行主标题、提案/建议单主标题、委托摘要句、MDX `h3` | 一屏内的次级扫读锚点，明显高于正文但严禁反超区块 `h2` |
| 区块标题 h2 | `--fs-h2` | `text-h2` | **20.0px** | **23.0px** | 24.0px | `.sect-hd` / `.page h2`、品牌名 `openOutcry`、弹窗标题 | 建立分节坐标系，保持大于 `row` 的层级秩序 |
| KPI 显示值 | `--fs-kpi` | `text-kpi` | **22.0px** | **26.4px** | 29.0px | 顶部 `StatBand` 净值/收益（工作台内按 `0.88×` 缩放约 23.2px） | 第一眼判读指标，不靠变色抢眼而靠字号与等宽字重 |
| 页面标题 h1 | `--fs-h1` | `text-h1` | **28.0px** | **34.0px** | 36.0px | 各路由 `.pagehead h1`、模拟时钟 `.big-clock`、窄屏 Hero 主句 | 与 18px 正文形成约 1.89× 层级差 |
| 主视觉 display | `--fs-display` | `text-display` | **36.0px** | **48.0px** | 52.0px | 委托台 Hero 主句、步骤序号 `.step-no` | 仅作页面首屏主锚点，避免与常规 `h1` 抢位 |
| 纯装饰 | — | — | 不限 | — | — | 6px 方点、分隔线、非文本图形 | 不承载可阅读文字即可；**任何承载信息的文本均 ≥ 14px** |

### 依据（公开规范）

- WCAG 2.2 · 1.4.4 Resize Text（200% 缩放不丢内容）：<https://www.w3.org/WAI/WCAG22/Understanding/resize-text>
- WCAG 2.2 · 1.4.12 Text Spacing：<https://www.w3.org/WAI/WCAG22/Understanding/text-spacing>
- WCAG 2.2 · 1.4.3 Contrast Minimum（正文 ≥4.5:1，大字 ≥3:1）& 1.4.11 Non-text Contrast（控件轮廓 ≥3:1）
- GOV.UK Design System · Type scale：<https://design-system.service.gov.uk/styles/type-scale>
- iOS Safari 输入框 `<16px` 自动缩放规避：<https://css-tricks.com/16px-or-larger-text-prevents-ios-form-zoom/>

---

## 2. 流体字号公式、工具类与五视口实算值

根字号 `16px`。所有字号均由 `src/styles/tokens.css` 的 `clamp(下限, 流式, 上限)` 生成：

```css
:root {
  --fs-min:     14px;
  --fs-display: clamp(36px, 1.3vw + 29.3px, 52px);
  --fs-h1:      clamp(28px, 0.7vw + 23.9px, 36px);
  --fs-h2:      clamp(20px, 0.32vw + 18.4px, 24px);
  --fs-kpi:     clamp(22px, 0.55vw + 18.5px, 29px);
  --fs-row:     clamp(18px, 0.22vw + 16.8px, 21px);
  --fs-body:    clamp(16.5px, 0.16vw + 15.7px, 18.5px);
  --fs-data:    clamp(16px, 0.14vw + 15px, 17.5px);
  --fs-sm:      clamp(15px, 0.14vw + 14.2px, 16.5px);
  --fs-micro:   clamp(14px, 0.08vw + 13.4px, 15px);

  --lh-body:  1.65;
  --lh-sm:    1.55;
  --lh-micro: 1.35;
  --lh-data:  1.25;
}
```

`src/styles/index.css` 的 `@theme inline` 将上述令牌映射为九个 Tailwind 工具类：`text-micro`、`text-note`（对应 `--fs-sm`）、`text-data`、`text-body`、`text-row`、`text-h2`、`text-kpi`、`text-h1`、`text-display`。

### 五个视口的计算字号（px）

| 级别 | 390 | 768 | 1280 | 1440 | 1920 |
|---|---|---|---|---|---|
| `display` | 36.0 | 39.3 | 45.9 | 48.0 | 52.0 |
| `h1` | 28.0 | 29.3 | 32.9 | 34.0 | 36.0 |
| `h2` | 20.0 | 20.9 | 22.5 | 23.0 | 24.0 |
| `kpi` | 22.0 | 22.7 | 25.5 | 26.4 | 29.0 |
| `row` | 18.0 | 18.5 | 19.6 | 20.0 | 21.0 |
| `body` | 16.5 | 16.9 | 17.7 | 18.0 | 18.5 |
| `data` | 16.0 | 16.1 | 16.8 | 17.0 | 17.5 |
| `note (sm)` | 15.0 | 15.3 | 16.0 | 16.2 | 16.5 |
| `micro` | 14.0 | 14.0 | 14.4 | 14.6 | 14.9 |

**同屏字号档位**：单屏核心层级控制在 4 档左右（例如 `34 / 23 / 18 / 16.2` 或 `26.4 / 20 / 18 / 14.6`），避免层级碎片化。

---

## 3. 组件、容器与图表联动规范（v3 新增）

字号放大后，如果不同步调整外框宽度、容器查询与 SVG `viewBox`，必然出现「字变大了但数字被裁、控件挤换行、图表刻度缩回 11px」的问题。必须同步遵守以下四条联动规则：

1. **外壳与控件尺度同步上调（`tokens.css` / `geometry.css` / `chrome.css`）**：
   - 左侧栏宽度 `--rail: 280px`（原 `268px`），保证 `16.2px` 导航项与两级任务树不提前截断；
   - 内容页宽度 `.page { max-width: 1240px }`（原 `1120px`），长文档阅读容器 `.mdx-doc` 保持 `max-width: 960px` 控制行宽；
   - 控件高度四档令牌：`--control-h-xs: 28px`、`--control-h-sm: 34px`、`--control-h-md: 40px`、`--control-h-lg: 46px`；步进器 `.stepper` 与工作台抽屉按钮 `.bench-act` 统一走 `--control-h-sm`（`34px`）；
   - 双栏工作台 `.bench-grid` 左会话栏采用流式宽 `clamp(330px, 27vw, 410px)`，让 `1280px` 下右侧工作台保有更宽操作空间。

2. **`StatBand` 使用容器查询而非仅靠视口宽度（`ui.css` / `training.css`）**：
   - `.band` 开启 `container-type: inline-size`：容器宽 **`> 680px` 时 4 列**、**`≤ 680px` 折成 2×2**、**`≤ 380px` 折成单列**；
   - `.band-cell b` 强制 `white-space: nowrap`，禁止 `+¥4,555.00` 的符号与数字断成两行；
   - 训练场 / 实战工作台内 `.bench-band .band-cell b` 采用 `calc(var(--fs-kpi) * 0.88)`（1440 下约 `23.2px`）并收紧内距 `16px 14px 18px`，使 1440 桌面保住单排 4 列而 1280 桌面自动优雅折成 2×2（修复此前 1280px `/live` 净值裁切问题）。

3. **SVG 图表 `viewBox` 视觉保真规范（`components/charts/*`）**：
   - SVG `<text>` 里的 `var(--fs-micro)` 会按 `容器真实宽度 / viewBox.width` 等比例缩放；若 `viewBox` 过大（例如 720 塞进 520px 卡片），14.6px 刻度视觉上会缩成 `10.5px`；
   - 约定：**图表 `viewBox` 宽度与 1440 桌面实际渲染宽度的缩放比应保持 `≥ 0.85×`**，并为刻度文字留足左右边距：
     - `EquityChart`：`W = 600`（原 `720`），`P = { l: 74, r: 16, t: 16, b: 30 }`
     - `DrawdownChart`：`W = 380`（原 `420`），`P = { l: 64, r: 16, t: 16, b: 30 }`
     - `ToolUsageChart`：`W = 380`（原 `420`），`ROW = 42`，`P = { l: 124, r: 40, t: 14 }`

4. **预渲染 Mermaid SVG 消费端兜底（`docs.css`）**：
   - `build-diagrams.mjs` 烘出的 Mermaid SVG 内部带有 `10px`/`12px` 内联样式；`docs.css` 在消费端强制对 `.edgeLabel`、`span`、`p`、`.noteText`、`.loopText`、`.sequenceNumber` 覆写 `font-size: var(--fs-micro) !important`，保证 `/guide` 下的流程图同样满足 `≥ 14px` 硬约束。

---

## 4. 密度预算（放不下就删，不许缩字）

1. **一屏（1440×940）内独立信息块 ≤ 12**。超了优先合并卡片或折叠进抽屉。
2. **单卡数值 ≤ 6**。超出改成可展开区。
3. **同一屏出现 ≥ 3 个同类微型标签**（chip/tag/stamp），合并成一行带分隔的快照行。
4. **一屏最多 2 个主按钮**，次级操作收进抽屉（`RunDrawer`）或折叠菜单。
5. **同一个事实只出现一次**：状态在页头说了，卡片里不再重复。
6. **任何“为了塞下而缩小字号”的方案一律驳回**——改容器或先删信息。

---

## 5. 断点策略

| 断点 | 作用位置 | 行为 |
|---|---|---|
| `@container (max-width: 680px)` / `(max-width: 380px)` | `.band`（`ui.css`） | 按数字带实际宽度切换 4 列 → 2×2 → 1 列，不依赖猜测视口 |
| `@media (max-width: 1240px)` | `.bench`（`training.css`） | 窄屏工作台流式单栏堆叠 |
| `@media (max-width: 1080px)` | `.hero-grid` / `.charts` / `.steps` / `.cols` | 英雄区、图表双栏、三步卡（`minmax(0, 1fr)` + `.step { min-width: 0 }`）与双栏文本切单栏 |
| `@media (max-width: 1023px)` | `.app-frame` / `.rail` / `.bench-grid` | 左侧常驻栏切为移动端抽屉，工作台切为 `MobileTaskView` + 助手浮动页 |
| `@media (max-width: 900px)` | `.page` | 页面内边距收窄为 `22px 18px 72px` |
| `@media (max-height: 1120px)` / `820px` | 仅限工作台滚动区 | **只压缩留白与 `.ledger-body` 高度，严禁再缩字号或单行截断 `.deck`** |

---

## 6. 中文排版与字体族规范（Signal Grid）

- **字体族（全站只保留两套无衬线材质 + 一套等宽数字）**：
  - 标题与正文（`--display` / `--sans`）：`'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', system-ui, sans-serif`（已弃用斜体展示字与衬线大标题，标题层级靠字号、字重 `600` 与留白拉开）。
  - 英文铭牌与序号（`--cond`）：本地打包 `'Oswald'`（`/fonts/oswald-500.woff2`，零外链依赖），仅用于短英文标签/序号，字距 `0.18em–0.2em`；中文主体**不加宽 `letter-spacing`**。
  - 数值、时间与代码（`--mono`）：`'JetBrains Mono', 'Geist Mono', 'Cascadia Mono', Consolas, 'Courier New', monospace`，关键数值容器统一 `font-variant-numeric: tabular-nums`。
- **行宽与断行**：`.deck` 限 `56ch–64ch`，`.mdx-doc` 限 `960px`，`text-wrap: pretty` 收回段尾孤字。
- **中英混排与标点**：中文与英文/数字之间留一个半角空格；中文语境使用全角标点与中文括号 `（）`。

---

## 7. 反模式清单（已修正与严禁回退项）

| 反模式 | 曾经出现的问题 | v3 正确做法 |
|---|---|---|
| 深色重构回缩基础令牌 | `--fs-body` 被压到 14–15px、`--fs-sm` 压到 13px，1440 下 96%+ 文本 ≤15px | `tokens.css` 全局上调至正文 18px、说明 16.2px、微标签下限 14px |
| 写死 px 或 Tailwind 默认类 | `text-[10px]` / `text-xs` 绕过流体标尺 | 全站仅允许九个语义类，`check:type` 静态扫描 0 处违规 |
| 矮屏媒体查询偷缩字号 | `@media (max-height: 820px)` 把 `h1` 乘以 0.84、把 `.deck` 截断成省略号 | 移除字号缩小与文本截断规则，只压缩滚动区高度 |
| `StatBand` 只看视口不看容器 | `1280px` `/live` 卡片只有 ~606px 却硬排 4 列，右侧金额被裁掉 | `.band` 改用 `@container (max-width: 680px)` 自动折 2×2 + `white-space: nowrap` |
| Grid 子项未设 `min-width: 0` | `390px` `/connect` 内 `pre.code` 撑出 8px 横向溢出 | `.steps` 改 `minmax(0, 1fr)` 且 `.step` 加 `min-width: 0` |
| SVG `viewBox` 过度压缩文字 | 720 宽 `viewBox` 缩进 520px 卡片，刻度视觉掉到 ~10.5px | 收窄 `viewBox`（`600` / `380` / `380`），同步加宽左侧刻度边距 |
| 旧版 `length` 内联映射残留 | 局部写 `text-[length:var(--fs-sm)]` | 统一收敛为 `text-micro / text-note / text-body` |

---

## 8. 验收标准与实测结果

### 验收标准

1. 七个路由（`studio / training / live / review / connect / protocol / guide`）× 五个视口（`390 / 768 / 1280 / 1440 / 1920`）：**所有可见文本节点 computed `font-size` ≥ 14px**；
2. 静态扫描：**0 处**源码硬编码 px 字号；
3. **0px** 横向溢出，弹窗焦点陷阱/ESC/滚动锁定正常，文字/SVG/边界对比度全部达标；
4. `tsc --noEmit`、`vitest run`、`vite build` 全部通过。

### 实测结果（Chromium 1243，2026-11-25，`npm run check:type -- --shots` & `npm run audit:ui`）

各视口 × 路由实测最小字号（px）与横向溢出：

| 视口 | studio | training | live | review | connect | protocol | guide | 横向溢出（全路由） |
|---|---|---|---|---|---|---|---|---|
| 390×844 | 14.0 | 14.0 | 14.0 | 14.0 | 14.0 | 14.0 | 14.0 | **0px** |
| 768×1024 | 14.0 | 14.0 | 14.0 | 14.0 | 14.0 | 14.0 | 14.0 | **0px** |
| 1280×800 | 14.4 | 14.4 | 14.4 | 14.4 | 14.4 | 14.4 | 14.4 | **0px** |
| 1440×940 | 14.6 | 14.6 | 14.6 | 14.6 | 14.6 | 14.6 | 14.6 | **0px** |
| 1920×1080 | 14.9 | 14.9 | 14.9 | 14.9 | 14.9 | 14.9 | 14.9 | **0px** |

- **低于 14px 节点数**：`0`（35 组全覆盖，含 `/live` 与 `/guide` MDX 图表页）；
- **横向溢出**：`0px`（所有 7 路由 × 5 视口）；
- **静态扫描**：写死 px 字号 `0 处`；
- **1440×940 下达到正文门槛（≥17px）的文本节点占比**：
  - 改前（2026-11-25 调整前）：`studio 2% / training 4% / live 4% / review 4% / connect 3% / protocol 4% / guide 2%`
  - 改后（v3）：**`studio 30% / training 20% / live 21% / review 10% / connect 17% / protocol 19% / guide 37%`**
- **UI 组件层回归（`npm run audit:ui`）**：1440 / 768 / 390 三档 × 7 路由全绿——对比度（文字 / SVG / 占位符 / 控件边界）、点按尺寸、弹窗焦点契约全部通过；
- **构建与单测**：`npm run typecheck` 通过、`npm run test:run`（3 files / 20 tests）通过、`npm run build` 通过；
- **已刷新截图**：`docs/shots/after-{390,768,1280,1440,1920}-{studio,training,live,review,connect,protocol,guide}.png`。

---

## 9. 怎么执行（给后续开发者）

1. 需要字号时，**只允许**从 `text-micro / text-note / text-data / text-body / text-row / text-h2 / text-kpi / text-h1 / text-display` 中选择，严禁写 px 或用 Tailwind 原生 `text-xs / text-sm / text-base`。
2. 新加一块内容前，先检查同屏信息块数量；装不下先合并或收进 `RunDrawer`，**绝不缩字**。
3. 新增图表必须按「渲染宽 / `viewBox` 宽 ≥ 0.85×」设定坐标与左边距，避免刻度被等比缩小。
4. 改完后先确保预览服务在运行，再依次跑：
   - `npm run typecheck && npm run test:run && npm run build`
   - `npm run check:type -- --shots`（并目视核对关键路由截图）
   - `npm run audit:ui`

---

## 10. 变更记录

### v3（2026-11-25 · Signal Grid 全局字号上调与容器联动）

解决 Signal Grid 深色重构后基础令牌回缩导致的整体偏小问题，将全站 7 路由字体整体放大至桌面 18px 正文基准并建立 14px 硬下限：

| 位置 / 令牌 | 改前（深色初版） | 改后（v3） | 说明 |
|---|---|---|---|
| 全局硬下限 `--fs-min` / `--fs-micro` | `13px` 固定 | `clamp(14px, 0.08vw + 13.4px, 15px)`（1440 下 `14.6px`） | 微标签、刻度、时间戳、Mermaid 边标签整体抬升 |
| 辅助说明 `--fs-sm`（`text-note`） | `13–13.5px` | `clamp(15px, 0.14vw + 14.2px, 16.5px)`（1440 下 `16.2px`） | 按钮、选项、KV 行、台账副行、页签 |
| 数据数值 `--fs-data`（`text-data`） | `13–14px` | `clamp(16px, 0.14vw + 15px, 17.5px)`（1440 下 `17.0px`） | 金额/盈亏、`当前训练` 汇总值 |
| 正文 `--fs-body`（`text-body`） | `14–15px` | `clamp(16.5px, 0.16vw + 15.7px, 18.5px)`（1440 下 `18.0px`） | 段落、对话正文、输入框、字段标题 |
| 行标题 `--fs-row` / 区块 `h2` | `15–16px` / `16–18px` | `18–21px` / `20–24px`（1440 下 `20.0px` / `23.0px`） | 修复并确保 `h2 > row > body` 单调层级 |
| KPI / `h1` / `display` | `18–24` / `21–28` / `30–44` | `22–29` / `28–36` / `36–52` | 1440 下分别对应 `26.4 / 34.0 / 48.0px` |
| 侧栏 / 页面 / 控件高度 | `268px` / `1120px` / `24-30-36-44` | `280px` / `1240px` / `28-34-40-46` | 同步放大交互热区与版面余量 |
| 图表 `viewBox` 与边距 | `720` / `420` / `420` | `600` / `380` / `380`（左边距 `74 / 64 / 124`） | 防止 SVG 缩放导致刻度变小或被裁切 |
| `StatBand` 与 `connect/390` | 固定视口断点，1280 `/live` 裁切；390 `/connect` +8px | `@container`（`680px / 380px`）+ `min-width: 0` | 全 7 路由 × 5 视口 0px 横向溢出 |

### v2（2026-10-29 · 浅纸原型字号硬下限落地，历史基线）

首次将 `StudioPage` 内 28 处硬编码 `10–13px` 清零，引入 `tokens.css` 流体标尺、`check-type-floor.mjs` 自动门禁与密度删减机制（当时确立正文 17–18px、下限 13px）。该版本的「密度靠删减不靠缩字」和「禁止硬编码 px」两条铁律在 v3 中完整继承并强化。
