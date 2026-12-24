// @vitest-environment happy-dom
import { render, cleanup } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as Orange from '../index';

afterEach(() => {
  cleanup();
});

const noop = () => {};

function AllComponentsShowcase() {
  return (
    <Orange.OrangeTooltipProvider>
      <Orange.OrangeToastProvider>
        <Orange.OrangeFoldSimulationProvider simulation={{ width: 841, height: 900, posture: 'book', hingeSize: 24 }}>
          <Orange.OrangePortalProvider value={null}>
            <Orange.OrangeWindowTitleBar
              title="标题"
              platform="windows"
              leading={<span>L</span>}
              center={<span>C</span>}
              trailing={<span>T</span>}
              onMinimize={noop}
              onMaximize={noop}
              onClose={noop}
            />
            <Orange.OrangeAdaptiveScaffold
              selectedId="home"
              onSelect={noop}
              items={[
                { id: 'home', label: '首页', badgeCount: 3, icon: () => <span>H</span> },
                { id: 'set', label: '设置', icon: () => <span>S</span> },
              ]}
              hotCornerAction={
                <Orange.OrangeHotCornerButton aria-label="热区">+</Orange.OrangeHotCornerButton>
              }
            >
              <Orange.OrangeCenteredContent maxWidth={960}>
                <Orange.OrangeAdaptiveColumns>
                  <Orange.OrangeGlassSurface level="L0" interactiveLight>L0</Orange.OrangeGlassSurface>
                  <Orange.OrangeGlassSurface level="L3" tier="soft">L3</Orange.OrangeGlassSurface>
                  <Orange.OrangeGlassSurface level="L5" tier="off">L5</Orange.OrangeGlassSurface>
                </Orange.OrangeAdaptiveColumns>
                <Orange.OrangeTwoPaneLayout
                  showHingeGuide
                  primary={<Orange.OrangeCard clickable>主区</Orange.OrangeCard>}
                  detail={<Orange.OrangeMetricCard label="延迟" value="12ms" delta="-2%" trend="up" />}
                />
                <Orange.OrangeThreePaneLayout
                  inspectorOpen={false}
                  primary={<div>目录</div>}
                  detail={<div>内容</div>}
                  inspector={<div>检查器</div>}
                />
                <Orange.OrangeFoldStageLayout
                  stage={<div>画布舞台</div>}
                  controls={<div>操控盘</div>}
                  showHingeGuide
                />
                <Orange.OrangeField label="名称" required description="字段提示">
                  <Orange.OrangeTextField defaultValue="demo" />
                </Orange.OrangeField>
                <Orange.OrangeButton>按钮</Orange.OrangeButton>
                <Orange.OrangeButton variant="secondary" loading>加载</Orange.OrangeButton>
                <Orange.OrangeIconButton aria-label="图标" selected>I</Orange.OrangeIconButton>
                <Orange.OrangeBadge count={120} max={99} />
                <Orange.OrangeBadge dot />
                <Orange.OrangeDivider />
                <Orange.OrangeDivider orientation="vertical" />
                <Orange.OrangeSwitch checked={false} onCheckedChange={noop} aria-label="开关" />
                <Orange.OrangeSlider value={0} min={-100} max={100} bipolarCenter={0} onValueChange={noop} aria-label="滑块" />
                <Orange.OrangeCheckbox checked="indeterminate" onCheckedChange={noop} label="半选" />
                <Orange.OrangeSegmentedTabs
                  value="a"
                  onValueChange={noop}
                  options={[{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]}
                />
                <Orange.OrangeScrollStrip>
                  <Orange.OrangeChip label="胶囊" selected swatchColor="#FF6A1A" modifiedDot />
                  <Orange.OrangeChip label="实心" variant="solid" size="xs" />
                </Orange.OrangeScrollStrip>
                <Orange.OrangeLabeledSlider label="曝光" value={0.5} min={-2} max={2} step={0.1} onValueChange={noop} />
                <Orange.OrangeSplitButton text="导出" shape="pill" onPrimaryClick={noop} onSecondaryClick={noop} />
                <Orange.OrangeHudPill onClick={noop}>HUD</Orange.OrangeHudPill>
                <Orange.OrangeLoadingPill text="加载中" onCancel={noop} />
                <Orange.OrangeTextField label="字段" value="abc" onChange={noop} />
                <Orange.OrangeSearchBar value="q" onChange={noop} shortcutHint="⌘K" />
                <Orange.OrangeTextArea label="多行" value="line1" onChange={noop} maxLength={50} />
                <Orange.OrangeSelect
                  value=""
                  onValueChange={noop}
                  placeholder="选一项"
                  options={[{ value: 'a', label: '甲' }, { value: 'b', label: '乙' }]}
                />
                <Orange.OrangeSelect
                  value="1"
                  onValueChange={noop}
                  options={Array.from({ length: 12 }, (_, i) => ({ value: String(i), label: `项 ${i}` }))}
                />
                <Orange.OrangeDropdownMenu
                  trigger={<Orange.OrangeButton size="sm">菜单</Orange.OrangeButton>}
                  items={[{ id: '1', label: '复制', shortcut: 'Mod+C', onSelect: noop }]}
                />
                <Orange.OrangeTooltip content="提示">
                  <button type="button">悬停</button>
                </Orange.OrangeTooltip>
                <Orange.OrangePopover trigger={<button type="button">气泡</button>}>
                  <div>气泡内容</div>
                </Orange.OrangePopover>
                <Orange.OrangeContextMenu items={[{ id: 'c', label: '操作', onSelect: noop }]}>
                  <div>右键区域</div>
                </Orange.OrangeContextMenu>
                <Orange.OrangePreferenceGroup title="设置组" footer="页脚">
                  <Orange.OrangePreferenceItem title="普通项" value={0} onClick={noop} />
                  <Orange.OrangePreferenceSwitch title="开关项" checked onCheckedChange={noop} />
                  <Orange.OrangePreferenceSlider title="滑块项" value={20} onValueChange={noop} unit="%" />
                  <Orange.OrangePreferenceCheckbox title="勾选" checked disabled onCheckedChange={noop} />
                  <Orange.OrangePreferenceRadio title="单选" selected onSelect={noop} />
                  <Orange.OrangePreferenceSelect
                    title="下拉"
                    value="a"
                    onValueChange={noop}
                    options={[{ value: 'a', label: '短' }]}
                  />
                </Orange.OrangePreferenceGroup>
                <Orange.OrangeTag tone="success">正常</Orange.OrangeTag>
                <Orange.OrangeStatusDot tone="primary" pulsing label="运行中" />
                <Orange.OrangeProgress value={50} showValue />
                <Orange.OrangeProgress variant="circular" value={70} showValue />
                <Orange.OrangeSkeleton className="h-4 w-20" />
                <Orange.OrangeSkeletonCard lines={2} />
                <Orange.OrangeEmptyState title="空" description="无内容" />
                <Orange.OrangeBannerTip tone="destructive" title="警告" dismissible />
                <Orange.OrangeDataTable
                  data={[{ id: '1', name: 'node-1', ms: 12 }]}
                  columns={[
                    { key: 'name', header: '名称', sortable: true },
                    { key: 'ms', header: '延迟', sortable: true },
                  ]}
                  rowKey={(r) => r.id}
                />
                <Orange.OrangeKeyValueRow label="键" value="值" copyable />
                <Orange.OrangeCodeBlock code="const a = 1;" showLineNumbers language="ts" />
                <Orange.OrangeFilterBar
                  options={[{ id: 'all', label: '全部', count: 1 }]}
                  selectedIds={['all']}
                  onChange={noop}
                />
                <Orange.OrangePagination page={2} totalPages={10} onPageChange={noop} />
                <Orange.OrangeCallout tone="warning" title="注意">内容</Orange.OrangeCallout>
                <Orange.OrangeChatBubble role="user" sender="我" timestamp="10:00">你好</Orange.OrangeChatBubble>
                <Orange.OrangeChatBubble role="assistant">回复</Orange.OrangeChatBubble>
                <Orange.OrangeChatBubble role="system">系统</Orange.OrangeChatBubble>
                <Orange.OrangeTypingIndicator />
                <Orange.OrangeComposerBar value="" onChange={noop} onSend={noop} />
                <Orange.OrangeFileDropzone onFiles={noop} accept=".png" />
                <Orange.OrangeFileTile name="Makefile" sizeText="1 KB" status="error" onRemove={noop} />
                <Orange.OrangeMediaGrid items={[{ id: 'm1', src: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=', alt: '图' }]} />
                <Orange.OrangeTreeView
                  nodes={[{ id: 'root', label: '根', children: [{ id: 'leaf', label: '子' }] }]}
                  defaultExpandedIds={['root']}
                />
                <Orange.OrangeAccordion items={[{ id: 'a1', title: '标题', content: '正文' }]} />
                <Orange.OrangeBreadcrumb items={[{ id: 'b1', label: '首页', href: '#' }, { id: 'b2', label: '详情' }]} />
                <Orange.OrangeSparkline data={[1, 1, 1]} />
                <Orange.OrangeRadioGroup value="x" onValueChange={noop} options={[{ value: 'x', label: 'X' }]} />
                <Orange.OrangeStepper value={2} onValueChange={noop} />
                <Orange.OrangeRangeSlider value={[10, 80]} onValueChange={noop} />
                <Orange.OrangeOtpField value="12" onValueChange={noop} length={6} />
                <Orange.OrangeTagInput tags={['a', 'b']} onTagsChange={noop} />
                <Orange.OrangeCountdownButton seconds={10} />
                <Orange.OrangeRatingBar value={3.5} allowHalf onValueChange={noop} />
                <Orange.OrangeCalendar value="2026-12-20" onChange={noop} />
                <Orange.OrangeDatePicker value="2026-12-20" onChange={noop} />
                <Orange.OrangeColorPicker value="#FF6A1A" onChange={noop} />
                <Orange.OrangeSectionHeader title="分组" count={2} />
                <Orange.OrangeListItem title="列表项" subtitle="描述" badgeCount={5} leading={<span>L</span>} trailing={<span>R</span>} onClick={noop} />
                <Orange.OrangeAvatar name="Alice 张" statusTone="success" />
                <Orange.OrangeAvatarGroup items={[{ id: '1', name: '林一' }, { id: '2', name: '陈二' }]} />
                <Orange.OrangeTimeline items={[{ id: 't1', title: '完成', status: 'completed' }]} />
                <Orange.OrangeStepIndicator steps={[{ id: 's1', label: '第一步' }, { id: 's2', label: '第二步' }]} currentStep={0} />
                <Orange.OrangeResultState tone="success" title="成功" />
                <Orange.OrangeLoadingOverlay open fullscreen={false} message="等待" />
                <Orange.OrangeBarChart data={[{ id: 'b1', label: '一', value: 0.4 }]} />
                <Orange.OrangeDonutChart data={[{ id: 'd1', label: 'A', value: 10, color: '#0F77FF' }]} />
                <Orange.OrangeGauge value={60} label="CPU" />
                <Orange.OrangeHeatmapGrid cells={[{ id: 'h1', value: 0.5 }]} />
                <Orange.OrangeComparisonBar segments={[{ id: 'c1', label: '甲', value: 50, color: '#0F77FF' }]} />
                <Orange.OrangeMetricRing rings={[{ id: 'r1', label: 'R', value: 50, max: 100, color: '#10A86B' }]} />
                <Orange.OrangeAtomTile title="原子" value={99} onClick={noop} sparklineData={[1, 2, 3]} />
                <Orange.OrangeScrollableTabs value="t1" onValueChange={noop} options={[{ value: 't1', label: 'T1' }]} />
                <Orange.OrangeExpandableCard title="折叠卡">内容</Orange.OrangeExpandableCard>
                <Orange.OrangeReadMoreText text="短文" />
                <Orange.OrangeNoticeBar text="公告" dismissible />
                <Orange.OrangeAudioPlayerBar title="音频" durationSeconds={60} />
                <Orange.OrangeFloatingToolbar selectedCount={2} actions={[{ id: 'a', label: '动作', onClick: noop }]} />
                <Orange.OrangeDialog open={false} onOpenChange={noop} title="弹窗">内容</Orange.OrangeDialog>
                <Orange.OrangeSheet open={false} onOpenChange={noop} title="面板">内容</Orange.OrangeSheet>
                <Orange.OrangeActionSheet open={false} onOpenChange={noop} actions={[{ id: '1', label: '项', onSelect: noop }]} />
                <Orange.OrangeImageViewer open={false} onOpenChange={noop} items={[]} />
                <Orange.OrangeCommandPalette open={false} onOpenChange={noop} items={[]} />
              </Orange.OrangeCenteredContent>
            </Orange.OrangeAdaptiveScaffold>
          </Orange.OrangePortalProvider>
        </Orange.OrangeFoldSimulationProvider>
      </Orange.OrangeToastProvider>
    </Orange.OrangeTooltipProvider>
  );
}

describe('full component suite rendering & SSR', () => {
  it('mounts every exported component cleanly in light and dark modes', () => {
    const light = render(
      <Orange.OrangeThemeProvider mode="light" defaultSeedColor="#FF6A1A">
        <AllComponentsShowcase />
      </Orange.OrangeThemeProvider>,
    );
    expect(light.container.innerHTML.length).toBeGreaterThan(500);
    light.unmount();

    const dark = render(
      <Orange.OrangeThemeProvider mode="dark" defaultSeedColor="#0F77FF">
        <AllComponentsShowcase />
      </Orange.OrangeThemeProvider>,
    );
    expect(dark.container.innerHTML.length).toBeGreaterThan(500);
    dark.unmount();
  });

  it('allows standalone components to render without OrangeThemeProvider', () => {
    const { getByText } = render(
      <>
        <Orange.OrangeGlassSurface level="L2">独立玻璃</Orange.OrangeGlassSurface>
        <Orange.OrangeHudPill>独立胶囊</Orange.OrangeHudPill>
        <Orange.OrangeWindowTitleBar title="独立顶栏" />
        <Orange.OrangeAdaptiveScaffold
          items={[{ id: 'a', label: 'A', icon: () => <span>A</span> }]}
          selectedId="a"
          onSelect={noop}
        >
          <div>独立页面</div>
        </Orange.OrangeAdaptiveScaffold>
      </>,
    );
    expect(getByText('独立玻璃')).toBeTruthy();
    expect(getByText('独立胶囊')).toBeTruthy();
    expect(getByText('独立顶栏')).toBeTruthy();
    expect(getByText('独立页面')).toBeTruthy();
  });

  it('renders cleanly on the server via renderToString without throwing', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const html = renderToString(
      <Orange.OrangeThemeProvider mode="system" defaultSeedColor="#FF6A1A">
        <AllComponentsShowcase />
      </Orange.OrangeThemeProvider>,
    );
    expect(html).toContain('标题');
    expect(html.length).toBeGreaterThan(500);
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  it('exports portal, dialog-sync, optional theme, and divider types cleanly', () => {
    expect(Orange.OrangePortalProvider).toBeTruthy();
    expect(typeof Orange.useOrangePortalContainer).toBe('function');
    expect(typeof Orange.useModalDialogSync).toBe('function');
    expect(typeof Orange.useOptionalOrangeTheme).toBe('function');
    expect(Orange.OrangeLocaleProvider).toBeTruthy();
    expect(typeof Orange.useOrangeLocale).toBe('function');
  });

  it('mounts open modal overlays cleanly on server and client', () => {
    const openModals = (
      <Orange.OrangeThemeProvider mode="dark" defaultSeedColor="#FF6A1A">
        <Orange.OrangeDialog open onOpenChange={noop} title="打开弹窗">内容</Orange.OrangeDialog>
        <Orange.OrangeSheet open onOpenChange={noop} title="打开面板">内容</Orange.OrangeSheet>
        <Orange.OrangeActionSheet open onOpenChange={noop} actions={[{ id: '1', label: '项', onSelect: noop }]} />
        <Orange.OrangeImageViewer open onOpenChange={noop} items={[{ id: 'i1', src: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=', alt: '图' }]} />
        <Orange.OrangeCommandPalette open onOpenChange={noop} items={[{ id: 'c1', label: '命令', onSelect: noop }]} />
      </Orange.OrangeThemeProvider>
    );
    const ssr = renderToString(openModals);
    expect(ssr).toContain('打开弹窗');
    expect(ssr).toContain('打开面板');

    const client = render(openModals);
    expect(client.getByText('打开弹窗')).toBeTruthy();
    expect(client.getByText('打开面板')).toBeTruthy();
    client.unmount();
  });
});
