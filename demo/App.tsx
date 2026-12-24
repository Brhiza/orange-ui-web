import { useMemo, useRef, useState } from 'react';
import {
  Activity,
  Bot,
  FolderKanban,
  LayoutGrid,
  Moon,
  Plus,
  Search,
  Settings,
  SlidersHorizontal,
  Sun,
} from 'lucide-react';
import {
  OrangeAdaptiveScaffold,
  OrangeButton,
  OrangeCommandPalette,
  OrangeFoldSimulationProvider,
  OrangeHotCornerButton,
  OrangeIconButton,
  OrangeLocaleProvider,
  OrangeSelect,
  OrangeThemeProvider,
  OrangeToastProvider,
  OrangeTooltipProvider,
  OrangeWindowTitleBar,
  formatShortcut,
  useOrangeRuntime,
  useOrangeTheme,
  useOrangeToast,
  type OrangeCommandItem,
  type OrangeFoldSimulation,
  type OrangeNavItem,
  type PartialOrangeLocale,
} from '../src';
import { ControlsTab, OverviewTab, SettingsTab } from './DemoTabs';
import { AiTab, OpsTab, WorkbenchTab } from './DemoProTabs';

const EN_DEMO_LOCALE: PartialOrangeLocale = {
  common: {
    confirm: 'Confirm',
    cancel: 'Cancel',
    close: 'Close',
    clear: 'Clear',
    reset: 'Reset',
    copy: 'Copy',
    copied: 'Copied',
    copyFailed: 'Copy failed',
    search: 'Search',
    noData: 'No data',
    noMatches: 'No matches',
    readMore: 'Read more',
    collapseText: 'Show less',
    dismiss: 'Dismiss',
    previous: 'Previous',
    next: 'Next',
    selectedCount: (count) => `${count} selected`,
  },
  nav: {
    primaryNavigation: 'Primary navigation',
    collapseSidebar: 'Collapse sidebar',
    expandSidebar: 'Expand sidebar',
    collapseBar: 'Collapse bar',
    expandBar: 'Expand bar',
    unreadBadge: (count) => `${count} unread`,
  },
  commandPalette: {
    title: 'Command Palette',
    searchPlaceholder: 'Search commands, pages, or actions…',
    empty: 'No matching commands',
    closeHint: 'Esc to close',
  },
  dataTable: {
    empty: 'No rows',
    sortLabel: 'Sort',
    sortDefault: 'Default order',
    sortAsc: (column) => `${column} (Asc)`,
    sortDesc: (column) => `${column} (Desc)`,
    actions: 'Actions',
  },
  pagination: {
    navLabel: 'Pagination',
    prev: 'Prev',
    next: 'Next',
    summary: (total, page, totalPages) => `${total} items · Page ${page}/${totalPages}`,
    pageAria: (page) => `Page ${page}`,
  },
  ai: {
    inputPlaceholder: 'Type a message…',
    send: 'Send',
    stop: 'Stop',
    typing: 'Thinking…',
  },
  audio: {
    play: 'Play',
    pause: 'Pause',
    live: 'LIVE',
    loadFailed: 'Audio failed to load',
  },
  dialog: {
    close: 'Close dialog',
    closeSheet: 'Close sheet',
    loading: 'Loading…',
    dragHandle: 'Drag to close',
  },
};

type ViewportPreset =
  | 'auto'
  | 'phone'
  | 'fold'
  | 'book'
  | 'tabletop'
  | 'desktop'
  | 'ultrawide';

const FOLD_PRESETS: Record<ViewportPreset, { label: string; sim: OrangeFoldSimulation | null }> = {
  auto: { label: '自适应', sim: null },
  phone: { label: '外屏 390', sim: { width: 390, height: 844, posture: 'flat' } },
  fold: { label: 'Fold6 841', sim: { width: 841, height: 900, posture: 'flat' } },
  book: { label: '书本半折', sim: { width: 841, height: 900, posture: 'book', hingeSize: 24 } },
  tabletop: { label: '悬停半折', sim: { width: 900, height: 841, posture: 'tabletop', hingeSize: 24 } },
  desktop: { label: '桌面 1180', sim: { width: 1180, height: 820, posture: 'flat' } },
  ultrawide: { label: '超宽 1600', sim: { width: 1600, height: 860, posture: 'flat' } },
};

function DemoWorkspaceInner({
  lang,
  onToggleLang,
  viewport,
  setViewport,
  simFrameRef,
}: {
  lang: 'zh' | 'en';
  onToggleLang: () => void;
  viewport: ViewportPreset;
  setViewport: (next: ViewportPreset) => void;
  simFrameRef: React.RefObject<HTMLDivElement | null>;
}) {
  const { resolvedDark, setMode, navStyle, setNavStyle, setSeedColor } = useOrangeTheme();
  const { showToast } = useOrangeToast();
  const runtime = useOrangeRuntime();
  const [tab, setTab] = useState('overview');
  const [paletteOpen, setPaletteOpen] = useState(false);

  const activeSim = FOLD_PRESETS[viewport].sim;

  const navItems: OrangeNavItem[] = useMemo(
    () => [
      { id: 'overview', label: '总览', icon: () => <LayoutGrid className="h-[18px] w-[18px]" /> },
      { id: 'ops', label: '运维', icon: () => <Activity className="h-[18px] w-[18px]" /> },
      { id: 'ai', label: 'AI', icon: () => <Bot className="h-[18px] w-[18px]" /> },
      { id: 'workbench', label: '工作台', icon: () => <FolderKanban className="h-[18px] w-[18px]" />, badgeCount: 2 },
      { id: 'controls', label: '组件', icon: () => <SlidersHorizontal className="h-[18px] w-[18px]" /> },
      { id: 'settings', label: '设置', icon: () => <Settings className="h-[18px] w-[18px]" /> },
    ],
    [],
  );

  const commands: OrangeCommandItem[] = useMemo(
    () => [
      { id: 'go-overview', label: '前往总览', group: '导航', onSelect: () => setTab('overview') },
      { id: 'go-ops', label: '前往运维表格', group: '导航', onSelect: () => setTab('ops') },
      { id: 'go-ai', label: '前往 AI 对话', group: '导航', onSelect: () => setTab('ai') },
      { id: 'go-workbench', label: '前往工作台三栏', group: '导航', onSelect: () => setTab('workbench') },
      { id: 'go-controls', label: '前往组件', group: '导航', onSelect: () => setTab('controls') },
      { id: 'go-settings', label: '前往设置', group: '导航', onSelect: () => setTab('settings') },
      { id: 'sim-auto', label: '端点：自适应视口', group: '端点', onSelect: () => setViewport('auto') },
      { id: 'sim-phone', label: '端点：外屏 390', group: '端点', onSelect: () => setViewport('phone') },
      { id: 'sim-fold', label: '端点：Fold6 841 展开态', group: '端点', onSelect: () => setViewport('fold') },
      { id: 'sim-book', label: '端点：书本半折', group: '端点', onSelect: () => setViewport('book') },
      { id: 'sim-tabletop', label: '端点：悬停半折', group: '端点', onSelect: () => setViewport('tabletop') },
      { id: 'sim-desktop', label: '端点：桌面 1180', group: '端点', onSelect: () => setViewport('desktop') },
      { id: 'sim-ultrawide', label: '端点：超宽 1600 三栏', group: '端点', onSelect: () => setViewport('ultrawide') },
      {
        id: 'toggle-dark',
        label: resolvedDark ? '切换浅色模式' : '切换纯黑 OLED',
        group: '主题',
        onSelect: () => setMode(resolvedDark ? 'light' : 'dark'),
      },
      {
        id: 'toggle-nav',
        label: navStyle === 'duo' ? '切换 OS7 贴边导航' : '切换 Duo 胶囊导航',
        group: '布局',
        onSelect: () => setNavStyle(navStyle === 'duo' ? 'classic' : 'duo'),
      },
      { id: 'seed-tangerine', label: '应用橘子橙主题', group: '主题', onSelect: () => setSeedColor('#FF6A1A') },
    ],
    [resolvedDark, navStyle, setMode, setNavStyle, setSeedColor],
  );

  const frameStyle = activeSim?.width ? { width: `${activeSim.width}px` } : { width: '100%' };
  const isSimCompactPhone = activeSim?.width !== undefined && activeSim.width < 600;

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-[var(--orange-page-bg)]">
        <OrangeWindowTitleBar
          title="Orange UI Web"
          platform="auto"
          onMinimize={() => showToast('已最小化窗口（模拟）')}
          onMaximize={() => showToast('已切换窗口最大化（模拟）')}
          onClose={() => showToast('已拦截窗口关闭（模拟）', 'warning')}
          center={
            <div className="hidden items-center gap-1 rounded-full bg-[var(--orange-input-surface)] p-1 lg:flex">
              {(Object.keys(FOLD_PRESETS) as ViewportPreset[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setViewport(key)}
                  className={`rounded-full px-2.5 py-1 text-[12px] font-medium transition-colors ${
                    viewport === key
                      ? 'bg-[var(--orange-card-surface)] text-[var(--orange-text-primary)] shadow-sm'
                      : 'text-[var(--orange-text-secondary)]'
                  }`}
                >
                  {FOLD_PRESETS[key].label}
                </button>
              ))}
            </div>
          }
          trailing={
            <div className="flex items-center gap-1.5">
              <div className="lg:hidden">
                <OrangeSelect
                  size="sm"
                  value={viewport}
                  onValueChange={(v) => setViewport(v as ViewportPreset)}
                  aria-label="端点姿态"
                  className="w-[104px]"
                  options={(Object.keys(FOLD_PRESETS) as ViewportPreset[]).map((key) => ({
                    value: key,
                    label: FOLD_PRESETS[key].label,
                  }))}
                />
              </div>
              <OrangeButton size="sm" variant="secondary" onClick={onToggleLang} aria-label="切换语言">
                {lang === 'zh' ? 'EN' : '中文'}
              </OrangeButton>
              <OrangeButton size="sm" variant="secondary" onClick={() => setPaletteOpen(true)} aria-label="命令面板">
                <Search className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{formatShortcut('Mod+K', runtime.os)}</span>
              </OrangeButton>
              <OrangeIconButton
                size="sm"
                variant="secondary"
                aria-label="切换明暗"
                onClick={() => setMode(resolvedDark ? 'light' : 'dark')}
              >
                {resolvedDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </OrangeIconButton>
            </div>
          }
        />

        <div
          className={`flex min-h-0 min-w-0 flex-1 overflow-x-auto ${
            activeSim !== null ? 'justify-start p-0 sm:p-3 xl:justify-center' : 'justify-center p-0'
          }`}
        >
          <div
            ref={simFrameRef}
            style={frameStyle}
            className={
              activeSim !== null
                ? 'relative mx-auto flex h-full shrink-0 min-w-0 overflow-hidden rounded-[24px] border border-[var(--orange-divider)] shadow-xl'
                : 'flex h-full min-h-0 min-w-0 w-full'
            }
          >
            <OrangeAdaptiveScaffold
              items={navItems}
              selectedId={tab}
              onSelect={setTab}
              contained={activeSim !== null}
              sidebarHeader={
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-[9px] bg-[var(--orange-primary)] text-[14px] font-bold text-[var(--orange-on-primary)]">
                    O
                  </span>
                  <span className="text-[16px] font-semibold text-[var(--orange-text-primary)]">
                    Orange UI
                  </span>
                </div>
              }
              hotCornerAction={
                <OrangeHotCornerButton emphasized aria-label="新建" onClick={() => showToast('快捷动作', 'success')}>
                  <Plus className="h-5 w-5" />
                </OrangeHotCornerButton>
              }
            >
              <div
                className={`${tab === 'workbench' ? 'w-full' : 'mx-auto w-full max-w-[1440px]'} ${
                  tab === 'ai' ? 'flex h-full min-h-0 flex-col' : ''
                } ${isSimCompactPhone ? 'p-4' : 'p-4 sm:p-6'}`}
              >
                {tab === 'overview' && <OverviewTab />}
                {tab === 'ops' && <OpsTab />}
                {tab === 'ai' && <AiTab />}
                {tab === 'workbench' && <WorkbenchTab onOpenPalette={() => setPaletteOpen(true)} />}
                {tab === 'controls' && <ControlsTab />}
                {tab === 'settings' && <SettingsTab />}
              </div>
            </OrangeAdaptiveScaffold>
          </div>
        </div>

        <OrangeCommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} items={commands} />
      </div>
  );
}

function DemoWorkspace({
  lang,
  onToggleLang,
}: {
  lang: 'zh' | 'en';
  onToggleLang: () => void;
}) {
  const [viewport, setViewport] = useState<ViewportPreset>('auto');
  const simFrameRef = useRef<HTMLDivElement | null>(null);
  const activeSim = FOLD_PRESETS[viewport].sim;

  return (
    <OrangeFoldSimulationProvider simulation={activeSim} viewportRef={simFrameRef}>
      <OrangeToastProvider>
        <DemoWorkspaceInner
          lang={lang}
          onToggleLang={onToggleLang}
          viewport={viewport}
          setViewport={setViewport}
          simFrameRef={simFrameRef}
        />
      </OrangeToastProvider>
    </OrangeFoldSimulationProvider>
  );
}

export default function App() {
  const [lang, setLang] = useState<'zh' | 'en'>('zh');
  return (
    <OrangeThemeProvider defaultMode="system" defaultSeedColor="#FF6A1A">
      <OrangeLocaleProvider locale={lang === 'en' ? EN_DEMO_LOCALE : undefined}>
        <OrangeTooltipProvider>
          <DemoWorkspace lang={lang} onToggleLang={() => setLang((v) => (v === 'zh' ? 'en' : 'zh'))} />
        </OrangeTooltipProvider>
      </OrangeLocaleProvider>
    </OrangeThemeProvider>
  );
}
