import { useState } from 'react';
import {
  Copy,
  Cpu,
  Layers,
  MoreHorizontal,
  Palette,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Zap,
} from 'lucide-react';
import {
  ORANGE_SEED_PRESETS,
  OrangeAccordion,
  OrangeAdaptiveColumns,
  OrangeAtomTile,
  OrangeBadge,
  OrangeBannerTip,
  OrangeBreadcrumb,
  OrangeButton,
  OrangeCard,
  OrangeCenteredContent,
  OrangeCheckbox,
  OrangeColorPicker,
  OrangeDialog,
  OrangeDivider,
  OrangeDropdownMenu,
  OrangeEmptyState,
  OrangeField,
  OrangeGlassSurface,
  OrangeIconButton,
  OrangeMetricCard,
  OrangeNoticeBar,
  OrangePopover,
  OrangePreferenceCheckbox,
  OrangePreferenceGroup,
  OrangePreferenceItem,
  OrangePreferenceRadio,
  OrangePreferenceSelect,
  OrangePreferenceSlider,
  OrangePreferenceSwitch,
  OrangeProgress,
  OrangeScrollableTabs,
  OrangeSearchBar,
  OrangeSegmentedTabs,
  OrangeSelect,
  OrangeSheet,
  OrangeSkeleton,
  OrangeSkeletonCard,
  OrangeSlider,
  OrangeSparkline,
  OrangeSwitch,
  OrangeTextArea,
  OrangeTextField,
  OrangeTooltip,
  formatShortcut,
  useOrangeRuntime,
  useOrangeTheme,
  useOrangeToast,
  useOrangeWindow,
  type OrangeGlassLevel,
} from '../src';
import {
  ChartsPanel,
  FormsProPanel,
  ListFlowPanel,
  OverlaysMediaPanel,
} from './DemoKitTabs';

const GLASS_LEVELS: OrangeGlassLevel[] = ['L0', 'L1', 'L2', 'L3', 'L4', 'L5'];
const FORM_LABEL = {
  phone: '外屏',
  'fold-inner': '折叠内屏',
  desktop: '桌面端',
  ultrawide: '超宽屏',
} as const;

export function OverviewTab() {
  const { showToast } = useOrangeToast();
  const win = useOrangeWindow();
  const runtime = useOrangeRuntime();
  const [bannerOpen, setBannerOpen] = useState(true);
  const [noticeOpen, setNoticeOpen] = useState(true);
  const [cacheActive, setCacheActive] = useState(true);
  const [guardActive, setGuardActive] = useState(false);

  return (
    <div className="flex flex-col gap-5">
      {noticeOpen && (
        <OrangeNoticeBar
          marquee
          dismissible
          onDismiss={() => setNoticeOpen(false)}
          text="已补齐全部表单、日历取色、列表时间线、SVG 图表与交互浮层，全端自适应就绪。"
        />
      )}

      {bannerOpen && (
        <OrangeBannerTip
          tone="info"
          title={`运行环境：${runtime.kind.toUpperCase()} · ${runtime.os} · ${win.width}px`}
          dismissible
          onDismiss={() => setBannerOpen(false)}
        />
      )}

      <OrangeAdaptiveColumns alignToHinge compactColumns={1} foldColumns={2} desktopColumns={3} ultrawideColumns={4}>
        <OrangeMetricCard
          label="当前端点"
          value={FORM_LABEL[win.formFactor]}
          delta={win.posture}
          trend="up"
          icon={<Layers className="h-4 w-4" />}
        />
        <OrangeMetricCard
          label="首帧渲染"
          value="6.2 ms"
          delta="60 FPS"
          trend="up"
          icon={<Zap className="h-4 w-4" />}
        />
        <OrangeMetricCard
          label="组件覆盖"
          value="100+"
          delta="全端就绪"
          trend="neutral"
          icon={<Cpu className="h-4 w-4" />}
        />
        <OrangeCard className="flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between text-[12px] font-medium text-[var(--orange-text-secondary)]">
            <span>QPS 趋势</span>
            <span className="text-[var(--orange-primary)]">+18%</span>
          </div>
          <OrangeSparkline data={[22, 34, 29, 46, 41, 63, 74]} width={160} height={38} className="w-full" />
        </OrangeCard>
      </OrangeAdaptiveColumns>

      <OrangeAdaptiveColumns alignToHinge compactColumns={1} foldColumns={2} desktopColumns={2} ultrawideColumns={2}>
        <OrangeAtomTile
          title="边缘缓存加速"
          subtitle="自动命中本地静态资源"
          value={96}
          unit="%"
          active={cacheActive}
          onToggle={setCacheActive}
          icon={<Zap className="h-4 w-4" />}
          sparklineData={[64, 72, 70, 82, 88, 96]}
        />
        <OrangeAtomTile
          title="健康巡检"
          subtitle="每 30 秒自动检测"
          value={12}
          unit="ms"
          active={guardActive}
          onToggle={setGuardActive}
          icon={<ShieldCheck className="h-4 w-4" />}
          sparklineData={[18, 16, 15, 14, 13, 12]}
        />
      </OrangeAdaptiveColumns>

      <OrangeCard className="flex flex-col gap-3">
        <div className="flex items-center justify-between text-[13px] font-medium">
          <span>镜像构建进度</span>
          <OrangeProgress variant="circular" value={78} size={30} showValue />
        </div>
        <OrangeProgress value={78} showValue />
      </OrangeCard>

      <section className="flex flex-col gap-2.5">
        <h2 className="px-1 text-[13px] font-medium text-[var(--orange-text-secondary)]">
          L0–L5 液态玻璃
        </h2>
        <div
          className="relative overflow-hidden rounded-[20px] p-4"
          style={{
            background:
              'linear-gradient(135deg, color-mix(in srgb, var(--orange-primary) 26%, transparent), color-mix(in srgb, var(--orange-action-link) 18%, transparent))',
          }}
        >
          <OrangeAdaptiveColumns alignToHinge compactColumns={1} foldColumns={2} desktopColumns={3} ultrawideColumns={3}>
            {GLASS_LEVELS.map((lv) => (
              <OrangeGlassSurface
                key={lv}
                level={lv}
                interactiveLight
                onClick={() => showToast(`已点击 ${lv} 玻璃层`)}
                className="orange-press-card flex cursor-pointer items-center justify-between rounded-[16px] px-4 py-5"
              >
                <span className="text-[16px] font-semibold text-[var(--orange-text-primary)]">
                  {lv}
                </span>
                <span className="text-[12px] text-[var(--orange-text-secondary)]">折射高光</span>
              </OrangeGlassSurface>
            ))}
          </OrangeAdaptiveColumns>
        </div>
      </section>
    </div>
  );
}

export function ControlsTab() {
  const { showToast } = useOrangeToast();
  const runtime = useOrangeRuntime();
  const [subTab, setSubTab] = useState('basic');
  const [sw, setSw] = useState(true);
  const [sliderVal, setSliderVal] = useState(64);
  const [checked, setChecked] = useState(true);
  const [seg, setSeg] = useState('duo');
  const [region, setRegion] = useState('cn-sh');
  const [text, setText] = useState('');
  const [notes, setNotes] = useState('');
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [loadingPreview, setLoadingPreview] = useState(false);

  return (
    <OrangeCenteredContent maxWidth={720}>
      <div className="flex flex-col gap-4">
        <OrangeScrollableTabs
          value={subTab}
          onValueChange={setSubTab}
          options={[
            { value: 'basic', label: '基础控件' },
            { value: 'forms', label: '进阶表单', badge: 8 },
            { value: 'list', label: '列表与流程', badge: 5 },
            { value: 'charts', label: '图表看板', badge: 6 },
            { value: 'media', label: '浮层与媒体', badge: 6 },
          ]}
        />

        {subTab === 'forms' && <FormsProPanel />}
        {subTab === 'list' && <ListFlowPanel />}
        {subTab === 'charts' && <ChartsPanel />}
        {subTab === 'media' && <OverlaysMediaPanel />}

        {subTab === 'basic' && (
          <>
            <OrangeBreadcrumb
              items={[
                { id: 'root', label: '工作区', onClick: () => showToast('返回工作区') },
                { id: 'ui', label: '组件库', onClick: () => showToast('返回组件库') },
                { id: 'forms', label: '表单与浮层' },
              ]}
            />

        <OrangeCard className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <OrangeButton onClick={() => showToast('主操作已触发', 'success')}>主按钮</OrangeButton>
            <OrangeButton variant="tonal" onClick={() => setDialogOpen(true)}>
              弹窗
            </OrangeButton>
            <OrangeButton variant="secondary" onClick={() => setSheetOpen(true)}>
              面板
            </OrangeButton>
            <OrangePopover
              trigger={
                <OrangeButton variant="secondary" size="sm">
                  气泡说明
                </OrangeButton>
              }
            >
              <div className="font-medium">轻量化气泡层</div>
              <div className="mt-1 text-[var(--orange-text-secondary)]">支持 Esc 与外部点击收起。</div>
            </OrangePopover>
          </div>
          <div className="flex items-center gap-2">
            <OrangeTooltip content="复制快捷配置">
              <OrangeIconButton
                size="sm"
                variant="secondary"
                aria-label="复制快捷配置"
                onClick={() => showToast('已复制配置')}
              >
                <Copy className="h-4 w-4" />
              </OrangeIconButton>
            </OrangeTooltip>
            <OrangeDropdownMenu
              trigger={
                <OrangeIconButton size="sm" aria-label="更多操作" title="更多操作">
                  <MoreHorizontal className="h-4 w-4" />
                </OrangeIconButton>
              }
              items={[
                { id: 'copy', label: '复制配置', shortcut: 'Mod+C', icon: <Copy className="h-3.5 w-3.5" />, onSelect: () => showToast('已复制') },
                { id: 'sync', label: '刷新', shortcut: 'Mod+R', icon: <RefreshCw className="h-3.5 w-3.5" />, onSelect: () => showToast('已刷新', 'success') },
                { id: 'sep', type: 'separator' },
                { id: 'del', label: '重置', destructive: true, icon: <Trash2 className="h-3.5 w-3.5" />, onSelect: () => showToast('已重置', 'warning') },
              ]}
            />
          </div>
        </OrangeCard>

        <OrangeCard className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <OrangeSegmentedTabs
              value={seg}
              onValueChange={setSeg}
              fullWidth={false}
              options={[
                { value: 'duo', label: 'Duo 胶囊' },
                { value: 'classic', label: 'OS7 贴边' },
                { value: 'desktop', label: '桌面侧栏' },
              ]}
            />
            <OrangeSelect
              size="xs"
              value={region}
              onValueChange={setRegion}
              aria-label="部署区域"
              options={[
                { value: 'cn-sh', label: '上海节点' },
                { value: 'cn-hk', label: '香港节点' },
                { value: 'edge-node', label: '边缘节点' },
              ]}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <OrangeCheckbox checked={checked} onCheckedChange={setChecked} label="启用弹性动效" />
            <OrangeCheckbox checked={loadingPreview} onCheckedChange={setLoadingPreview} label="骨架屏预览" />
            <OrangeSwitch checked={sw} onCheckedChange={setSw} aria-label="状态开关" />
          </div>
          <OrangeSlider value={sliderVal} onValueChange={setSliderVal} aria-label="数值滑块" />
        </OrangeCard>

        {loadingPreview ? (
          <div className="flex flex-col gap-3">
            <OrangeSkeletonCard lines={3} />
            <div className="flex items-center gap-2">
              <OrangeSkeleton className="h-8 w-8 rounded-full" />
              <OrangeSkeleton className="h-4 flex-1" />
            </div>
          </div>
        ) : (
          <OrangeCard className="flex flex-col gap-3">
            <OrangeSearchBar value={search} onChange={setSearch} shortcutHint={formatShortcut('Mod+K', runtime.os)} />
            <OrangeTextField
              label="服务地址"
              size="xs"
              bordered
              value={text}
              onChange={setText}
              placeholder="http://127.0.0.1:8080"
            />
            <OrangeTextArea
              label="运行备注"
              value={notes}
              onChange={setNotes}
              maxLength={120}
              placeholder="支持多行自动增高与字数统计"
            />
            <OrangeDivider />
            <div className="flex flex-wrap items-center gap-3 text-[12px] text-[var(--orange-text-secondary)]">
              <span className="inline-flex items-center gap-1.5">
                未读
                <OrangeBadge count={8} />
              </span>
              <OrangeDivider orientation="vertical" className="h-4" />
              <span className="inline-flex items-center gap-1.5">
                超限
                <OrangeBadge count={128} max={99} />
              </span>
              <OrangeDivider orientation="vertical" className="h-4" />
              <span className="inline-flex items-center gap-1.5">
                红点
                <OrangeBadge dot />
              </span>
            </div>
          </OrangeCard>
        )}

        <OrangeCard className="flex flex-col gap-3">
          <form
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              showToast(`提交：${String(fd.get('serviceName') ?? '')} · ${String(fd.get('env') ?? '')}`, 'success');
            }}
          >
            <OrangeField
              label="服务名称（OrangeField + 非受控）"
              required
              description="通过原生 FormData 直接收集，支持默认初始值"
            >
              <OrangeTextField name="serviceName" defaultValue="orange-gateway" placeholder="输入服务名称" />
            </OrangeField>
            <OrangeField label="部署环境" description="自动关联 id / aria-describedby">
              <OrangeSegmentedTabs
                name="env"
                defaultValue="prod"
                fullWidth={false}
                options={[
                  { value: 'dev', label: '开发' },
                  { value: 'staging', label: '预发' },
                  { value: 'prod', label: '生产' },
                ]}
              />
            </OrangeField>
            <div className="flex justify-end">
              <OrangeButton type="submit" size="sm" variant="tonal">
                提交表单
              </OrangeButton>
            </div>
          </form>
        </OrangeCard>

        <OrangeEmptyState
          title="表单/设置不强拆左右屏"
          description="平展 841px 下保持居中阅读宽度，避免无意义的左右挤压。"
          action={<OrangeButton size="xs" variant="tonal" onClick={() => showToast('已刷新详情')}>刷新</OrangeButton>}
        />

        <OrangeAccordion
          defaultValue="a1"
          items={[
            { id: 'a1', title: '折叠屏三态断点说明', content: '外屏 < 600px，Fold 6 展开内屏 600–899px，桌面 >= 900px，超宽 >= 1440px。' },
            { id: 'a2', title: 'Wails / MyGo 桌面适配', content: '自动识别 macOS / Windows 宿主并格式化 ⌘ / Ctrl 快捷键。' },
          ]}
        />
          </>
        )}
      </div>

      <OrangeDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title="确认发布"
        description="支持弹窗内嵌套下拉选择与 Top Layer 提示。"
        footer={
          <>
            <OrangeButton variant="secondary" onClick={() => setDialogOpen(false)}>
              取消
            </OrangeButton>
            <OrangeButton variant="tonal" onClick={() => showToast('弹窗内触发 Toast 成功', 'success')}>
              弹出提示
            </OrangeButton>
            <OrangeButton
              onClick={() => {
                setDialogOpen(false);
                showToast('已确认', 'success');
              }}
            >
              确认
            </OrangeButton>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <p>原生模态层支持 Esc 键与遮罩轻触关闭。</p>
          <OrangeSelect
            value={region}
            onValueChange={setRegion}
            aria-label="弹窗内部区域"
            options={[
              { value: 'cn-sh', label: '上海节点' },
              { value: 'cn-hk', label: '香港节点' },
              { value: 'edge-node', label: '边缘节点' },
            ]}
          />
        </div>
      </OrangeDialog>

      <OrangeSheet open={sheetOpen} onOpenChange={setSheetOpen} side="auto" title="自适应操作面板">
        <div className="flex flex-col gap-2 py-2">
          <p className="text-[12px] text-[var(--orange-text-secondary)]">
            外屏与悬停半折走底部抽屉，展开态与桌面自动切右侧拇指抽屉。
          </p>
          <OrangeButton fullWidth variant="secondary" onClick={() => { setSheetOpen(false); showToast('已复制配置'); }}>
            复制配置
          </OrangeButton>
          <OrangeButton fullWidth onClick={() => setSheetOpen(false)}>
            完成
          </OrangeButton>
        </div>
      </OrangeSheet>
    </OrangeCenteredContent>
  );
}

export function SettingsTab() {
  const {
    resolvedDark,
    setMode,
    seedColor,
    setSeedColor,
    tintSurfaces,
    setTintSurfaces,
    density,
    setDensity,
    navStyle,
    setNavStyle,
    railSide,
    setRailSide,
  } = useOrangeTheme();
  const [blurStrength, setBlurStrength] = useState(80);
  const [autoSave, setAutoSave] = useState(true);
  const [quality, setQuality] = useState('balanced');

  return (
    <OrangeCenteredContent maxWidth={640} avoidHingeOnBook="end">
      <div className="flex flex-col gap-5">
        <OrangePreferenceGroup title="主题与色彩" footer="支持预设或下方自定义种子色实时联动。">
          <OrangePreferenceSwitch title="纯黑 OLED 深色" checked={resolvedDark} onCheckedChange={(v) => setMode(v ? 'dark' : 'light')} />
          <OrangePreferenceSwitch title="氛围表面着色" checked={tintSurfaces} onCheckedChange={setTintSurfaces} />
          <OrangePreferenceCheckbox title="自动保存配色" summary="本地记住最近一次选择的种子色" checked={autoSave} onCheckedChange={setAutoSave} />
          <OrangePreferenceItem
            title="品牌种子色"
            icon={<Palette className="h-4 w-4" />}
            showChevron={false}
            trailing={
              <div className="flex items-center gap-1.5">
                {ORANGE_SEED_PRESETS.map((preset) => {
                  const active = seedColor === preset.seedColor;
                  const swatch = preset.seedColor ?? '#0F77FF';
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      aria-label={preset.displayName}
                      title={preset.displayName}
                      onClick={() => setSeedColor(preset.seedColor)}
                      className={`h-6 w-6 rounded-full border-2 transition-transform ${
                        active ? 'scale-110 border-[var(--orange-text-primary)]' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: swatch }}
                    />
                  );
                })}
              </div>
            }
          />
        </OrangePreferenceGroup>

        <OrangeColorPicker
          value={seedColor ?? '#0F77FF'}
          onChange={(hex) => setSeedColor(hex)}
        />

        <OrangePreferenceGroup title="全端与折叠屏布局">
          <OrangePreferenceSelect
            title="导航风格"
            value={navStyle}
            onValueChange={(v) => setNavStyle(v as 'duo' | 'classic')}
            options={[
              { value: 'duo', label: 'Duo 胶囊' },
              { value: 'classic', label: 'OS7 贴边' },
            ]}
          />
          <OrangePreferenceSwitch title="桌面紧凑密度" checked={density === 'compact'} onCheckedChange={(v) => setDensity(v ? 'compact' : 'comfortable')} />
          <OrangePreferenceSwitch title="左手镜像侧栏" checked={railSide === 'start'} onCheckedChange={(v) => setRailSide(v ? 'start' : 'end')} />
          <OrangePreferenceRadio title="渲染均衡档" summary="兼顾模糊质感与续航" selected={quality === 'balanced'} onSelect={() => setQuality('balanced')} />
          <OrangePreferenceRadio title="渲染高画质" summary="完整多层折射与镜面高光" selected={quality === 'high'} onSelect={() => setQuality('high')} />
          <OrangePreferenceSlider title="玻璃折射强度" value={blurStrength} onValueChange={setBlurStrength} unit="%" />
        </OrangePreferenceGroup>
      </div>
    </OrangeCenteredContent>
  );
}
