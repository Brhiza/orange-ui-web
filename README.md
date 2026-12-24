# Orange UI Web

面向 **Web、折叠屏浏览器（vivo X Fold 6）与 Go 壳桌面端（Wails / MyGo）** 的 React + Tailwind CSS v4 + Radix UI 组件库，与原生 Android 版 `orange-ui` 共享同一套设计变量（[tokens/orange-tokens.json](tokens/orange-tokens.json)）。

## 四端自适应矩阵

| 端点 | 宽度与条件 | 导航与分栏 | 列数与桌面能力 |
|---|---|---|---|
| **折叠屏外屏 / 手机** | `< 600px` | 底部 54px Duo 悬浮胶囊 / OS7 贴底栏（下拉自动收纳） | 1 列；`OrangeDataTable` 自动转堆叠卡片 |
| **Fold 6 展开与半折** | `600–899px`（含 `841px`） | 右/左手 Duo 竖向胶囊 + 54px 热区钮；`book`/`tabletop` 自动避让折痕 | 2 列；`4:6` 或折痕分屏 |
| **桌面标准窗** | `900–1439px` | 左侧 224px 常驻宽侧栏（可折叠为 68px 图标栏） | 3 列；左栏 360px 封顶双栏 |
| **超宽屏 / 大工作台** | `>= 1440px` | 224px / 68px 侧栏 + `OrangeThreePaneLayout` 三栏同屏 | 4 列；右侧检查器常驻展开 |

- **宿主与系统感知**：`useOrangeRuntime()` 自动识别 `wails`、`mygo`、`pwa`、`browser` 及系统类型，`OrangeWindowTitleBar` 自动切换 macOS 交通灯留白与 Windows 窗口按钮，`formatShortcut("Mod+K")` 自动输出 `⌘K` 或 `Ctrl+K`。

## 100+ 核心组件一览

- **主题、国际化与折叠屏底座**：`OrangeThemeProvider`、`OrangeLocaleProvider`、`useOrangeLocale`、`OrangePortalProvider`、`OrangeTooltipProvider`、`OrangeFoldSimulationProvider`、`useOrangeWindow`、`useOrangeRuntime`、`useOrangeHotkeys`、`useControllableState`、`useFoldSafeOverlay`、`useFoldCollisionPadding`、`OrangeGlassSurface`（L0–L5）
- **导航与多栏骨架**：`OrangeAdaptiveScaffold`（支持 `duoInsetMode="overlay"`、`tabletop` 悬停降级底栏与 `maxCompactItems` 自动收纳）、`OrangeTwoPaneLayout`（最小宽守卫 / 可折叠主栏 / 可拖拽分隔条）、`OrangeFoldStageLayout`（平展画布+底操控，`tabletop` 悬停上展示下操控）、`useOrangeMasterDetail`（外屏↔内屏无感开合接续）、`OrangeThreePaneLayout`、`OrangeAdaptiveColumns`（`@container` 与 `alignToHinge`）、`OrangeCenteredContent`（`avoidHingeOnBook`）、`OrangeScrollStrip`、`OrangeScrollableTabs`、`OrangeBreadcrumb`
- **桌面端外壳**：`OrangeWindowTitleBar`、`OrangeCommandPalette`（`⌘K`/`Ctrl+K`）、`OrangeContextMenu`
- **图表与可视化套件**：`OrangeBarChart`、`OrangeDonutChart`、`OrangeGauge`、`OrangeHeatmapGrid`、`OrangeComparisonBar`、`OrangeMetricRing`、`OrangeAtomTile`、`OrangeSparkline`
- **通用列表、头像与流程**：`OrangeListItem`、`OrangeSectionHeader`、`OrangeAvatar`、`OrangeAvatarGroup`、`OrangeTimeline`、`OrangeStepIndicator`、`OrangeResultState`
- **运维与数据展示**：`OrangeDataTable`、`OrangeFilterBar`、`OrangePagination`、`OrangeKeyValueRow`、`OrangeCodeBlock`、`OrangeTag`、`OrangeBadge`、`OrangeDivider`、`OrangeStatusDot`、`OrangeProgress`、`OrangeSkeleton`、`OrangeSkeletonCard`、`OrangeEmptyState`、`OrangeBannerTip`、`OrangeNoticeBar`
- **AI 工作台套件**：`OrangeComposerBar`（IME 保护）、`OrangeChatBubble`、`OrangeTypingIndicator`、`OrangeCallout`
- **文件、媒体与内容扩展**：`OrangeFileDropzone`、`OrangeFileTile`、`OrangeMediaGrid`、`OrangeImageViewer`、`OrangeAudioPlayerBar`、`OrangeTreeView`、`OrangeAccordion`、`OrangeExpandableCard`、`OrangeReadMoreText`、`OrangeFloatingToolbar`
- **表单、选择器与浮层**：`OrangeField`（统一 label / 必填 / 说明 / 错误与 `aria-*` 关联）、`OrangeButton`、`OrangeIconButton`、`OrangeHotCornerButton`、`OrangeChip`、`OrangeSplitButton`、`OrangeHudPill`、`OrangeLoadingPill`、`OrangeLabeledSlider`、`OrangeCard`、`OrangeMetricCard`、`OrangeSwitch`、`OrangeSlider`、`OrangeRangeSlider`、`OrangeCheckbox`、`OrangeRadioGroup`、`OrangeStepper`、`OrangeOtpField`、`OrangeTagInput`、`OrangeCountdownButton`、`OrangeRatingBar`、`OrangeCalendar`（区间自动双月）、`OrangeDatePicker`、`OrangeColorPicker`（`@container` 横向工作台）、`OrangeSegmentedTabs`、`OrangeSelect`、`OrangeDropdownMenu`、`OrangeTooltip`、`OrangePopover`、`OrangeTextField`、`OrangeTextArea`、`OrangeSearchBar`、`OrangeDialog`、`OrangeSheet`（支持 `side="auto"`）、`OrangeActionSheet`、`OrangeLoadingOverlay`、`OrangePreference*`（7 类设置项）、`OrangeToast`（含操作按钮与折痕安全定位）

## 快速接入

```tsx
import 'orange-ui-web/styles.css';
import { OrangeThemeProvider, OrangeToastProvider, OrangeButton } from 'orange-ui-web';

export function App() {
  return (
    <OrangeThemeProvider defaultMode="system" defaultSeedColor="#FF6A1A">
      <OrangeToastProvider>
        <OrangeButton>开始使用</OrangeButton>
      </OrangeToastProvider>
    </OrangeThemeProvider>
  );
}
```

桌面端紧凑工作台可在 `OrangeThemeProvider` 传入 `density="compact"`（对应 `data-orange-density="compact"`，粗指触控设备会自动保底不缩减热区）。

宿主若无需全局 Preflight 重置（如嵌入已有旧站），可引入预编译无 Preflight 样式：

```ts
import 'orange-ui-web/styles-no-preflight.css';
```

宿主已使用 Tailwind v4 时，也可改为引入纯变量样式（零 Preflight）并显式扫描组件产物：

```css
@import "tailwindcss";
@import "orange-ui-web/tokens.css";
/* 按宿主 CSS 文件相对 node_modules 的层级调整路径 */
@source "../node_modules/orange-ui-web/dist/**/*.js";
```

## 远程安装与本地联调

### 1. 远程安装（推荐，适用于正式项目 / CI / Cloudflare Pages / Docker）

使用 npm 12+（Node 24+）时，需先在业务项目根目录 `.npmrc` 添加一行 `allow-remote=root`（仅放行根项目直连 URL）：

```ini
# .npmrc
allow-remote=root
```

```sh
# 锁定版本安装（推荐）
npm install https://github.com/Brhiza/orange-ui-web/releases/download/v0.3.0/orange-ui-web-0.3.0.tgz

# 或安装最新 Release
npm install https://github.com/Brhiza/orange-ui-web/releases/latest/download/orange-ui-web.tgz
```

在应用入口导入样式：

```ts
import 'orange-ui-web/styles.css';
```

### 2. 本地改库联调

仅在修改本仓库源码联调时，临时在业务项目的 `package.json` 中指向本地目录，改完后在本仓库运行 `npm run build:lib`：

```json
"orange-ui-web": "file:../orange-ui-web"
```

## 本地开发与校验

```sh
npm run dev       # 启动交互式展示台（支持 7 种端点/折叠姿态一键切换）
npm run test      # 运行单元测试
npm run typecheck # TypeScript 严格检查
npm run build:lib # 构建 npm 库产物至 dist/
npm run build     # 构建展示台至 dist-demo/
```
