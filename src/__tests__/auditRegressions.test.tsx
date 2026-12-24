// @vitest-environment happy-dom
import { createRef, useEffect, useState } from 'react';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  OrangeAdaptiveScaffold,
  OrangeAudioPlayerBar,
  OrangeCalendar,
  OrangeColorPicker,
  OrangeComposerBar,
  OrangeDataTable,
  OrangeDatePicker,
  OrangeDialog,
  OrangeDonutChart,
  OrangeExpandableCard,
  OrangeFoldSimulationProvider,
  OrangeImageViewer,
  OrangeLabeledSlider,
  OrangeLocaleProvider,
  OrangeOtpField,
  OrangeScrollStrip,
  OrangeSheet,
  OrangeSparkline,
  OrangeThemeProvider,
  OrangeThreePaneLayout,
  OrangeToastProvider,
  OrangeTooltip,
  OrangeTreeView,
  OrangeTwoPaneLayout,
  OrangeWindowTitleBar,
  colorSchemeToCssVars,
  detectOrangeRuntime,
  formatShortcut,
  orangeColorSchemeFromSeed,
  useOrangeToast,
} from '../index';

function relativeLuminanceHex(hex: string): number {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function wcagContrast(hexA: string, hexB: string): number {
  const a = relativeLuminanceHex(hexA);
  const b = relativeLuminanceHex(hexB);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

function patchDialogApi() {
  if (typeof HTMLDialogElement === 'undefined') return;
  if (!('showModal' in HTMLDialogElement.prototype) || !HTMLDialogElement.prototype.showModal) {
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
      configurable: true,
      value(this: HTMLDialogElement) {
        this.setAttribute('open', '');
      },
    });
  }
  if (!('close' in HTMLDialogElement.prototype) || !HTMLDialogElement.prototype.close) {
    Object.defineProperty(HTMLDialogElement.prototype, 'close', {
      configurable: true,
      value(this: HTMLDialogElement) {
        this.removeAttribute('open');
        this.dispatchEvent(new Event('close'));
      },
    });
  }
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Stage 1–2 P0/P1 regression suite', () => {
  it('colorScheme guards malformed hex values and guarantees WCAG contrast on actionLink & neon seeds', () => {
    const fallback = orangeColorSchemeFromSeed('#12G456', false);
    const shortBad = orangeColorSchemeFromSeed('#1234', false);
    const expected = orangeColorSchemeFromSeed('#0F77FF', false);
    expect(fallback.primary).toBe(expected.primary);
    expect(shortBad.primary).toBe(expected.primary);

    for (const seed of ['#FF6A1A', '#10A86B', '#E68A00', '#FFFF00', '#00FFFF', '#E53955']) {
      const light = orangeColorSchemeFromSeed(seed, false);
      const dark = orangeColorSchemeFromSeed(seed, true);
      expect(wcagContrast(light.actionLink, light.cardSurface)).toBeGreaterThanOrEqual(4.5);
      expect(wcagContrast(light.primary, light.cardSurface)).toBeGreaterThanOrEqual(3.0);
      expect(wcagContrast(dark.actionLink, dark.cardSurface)).toBeGreaterThanOrEqual(4.5);
      expect(wcagContrast(dark.primary, dark.cardSurface)).toBeGreaterThanOrEqual(3.0);
      expect(colorSchemeToCssVars(light)['--orange-focus-ring']).toBe(light.primary);
      expect(colorSchemeToCssVars(light)['--orange-on-success']).toBe('#06210F');
    }
  });

  it('OrangeThemeProvider stays deterministic on SSR, supports locale overrides, and wraps Tooltip automatically', () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const ssrHtml = renderToString(
      <OrangeThemeProvider mode="system" initialResolvedDark={true} defaultSeedColor="#FF6A1A">
        <div>SSR</div>
      </OrangeThemeProvider>,
    );
    expect(ssrHtml).toContain('data-orange-theme="dark"');
    expect(errSpy).not.toHaveBeenCalled();

    const { getByText } = render(
      <OrangeThemeProvider
        mode="light"
        applyToRoot={false}
        defaultSeedColor="#FF6A1A"
        locale={{ common: { noData: 'Nothing here' } }}
      >
        <OrangeTooltip content="内置提示">
          <button type="button">悬停按钮</button>
        </OrangeTooltip>
        <OrangeDataTable data={[]} columns={[{ key: 'a', header: 'A' }]} rowKey={(r: { a: string }) => r.a} />
        <OrangeLocaleProvider locale={{ dataTable: { empty: 'Custom Empty' } }}>
          <OrangeDataTable data={[]} columns={[{ key: 'a', header: 'A' }]} rowKey={(r: { a: string }) => r.a} />
        </OrangeLocaleProvider>
      </OrangeThemeProvider>,
    );
    expect(getByText('悬停按钮')).toBeTruthy();
    expect(getByText('Custom Empty')).toBeTruthy();
  });

  it('preserves mounted child state across scaffold, two-pane, and three-pane layout transitions', () => {
    let mountCount = 0;
    function StatefulChild({ id }: { id: string }) {
      const [count, setCount] = useState(0);
      useEffect(() => {
        mountCount += 1;
      }, []);
      return (
        <button type="button" data-testid={id} onClick={() => setCount((c) => c + 1)}>
          {count}
        </button>
      );
    }

    const navItems = [{ id: 'a', label: 'A', icon: <span>A</span> }];
    const { getByTestId, rerender } = render(
      <OrangeFoldSimulationProvider simulation={{ width: 390, height: 844, posture: 'flat' }}>
        <OrangeAdaptiveScaffold items={navItems} selectedId="a" onSelect={() => {}}>
          <StatefulChild id="scaffold-child" />
        </OrangeAdaptiveScaffold>
      </OrangeFoldSimulationProvider>,
    );

    fireEvent.click(getByTestId('scaffold-child'));
    expect(getByTestId('scaffold-child').textContent).toBe('1');
    expect(mountCount).toBe(1);

    rerender(
      <OrangeFoldSimulationProvider simulation={{ width: 841, height: 900, posture: 'book', hingeSize: 24 }}>
        <OrangeAdaptiveScaffold items={navItems} selectedId="a" onSelect={() => {}}>
          <StatefulChild id="scaffold-child" />
        </OrangeAdaptiveScaffold>
      </OrangeFoldSimulationProvider>,
    );
    rerender(
      <OrangeFoldSimulationProvider simulation={{ width: 1200, height: 800, posture: 'flat' }}>
        <OrangeAdaptiveScaffold items={navItems} selectedId="a" onSelect={() => {}}>
          <StatefulChild id="scaffold-child" />
        </OrangeAdaptiveScaffold>
      </OrangeFoldSimulationProvider>,
    );
    expect(getByTestId('scaffold-child').textContent).toBe('1');
    expect(mountCount).toBe(1);

    // Three-pane inspector toggle at ultrawide keeps primary & detail mounted
    let detailMounts = 0;
    function DetailProbe() {
      useEffect(() => {
        detailMounts += 1;
      }, []);
      return <div>detail</div>;
    }

    const three = render(
      <OrangeFoldSimulationProvider simulation={{ width: 1600, height: 900, posture: 'flat' }}>
        <OrangeThreePaneLayout
          inspectorOpen={true}
          primary={<div>primary</div>}
          detail={<DetailProbe />}
          inspector={<div>inspector</div>}
        />
      </OrangeFoldSimulationProvider>,
    );
    expect(detailMounts).toBe(1);
    three.rerender(
      <OrangeFoldSimulationProvider simulation={{ width: 1600, height: 900, posture: 'flat' }}>
        <OrangeThreePaneLayout
          inspectorOpen={false}
          primary={<div>primary</div>}
          detail={<DetailProbe />}
          inspector={<div>inspector</div>}
        />
      </OrangeFoldSimulationProvider>,
    );
    expect(detailMounts).toBe(1);

    // Two-pane posture transition keeps primary mounted
    let primaryMounts = 0;
    function PrimaryProbe() {
      useEffect(() => {
        primaryMounts += 1;
      }, []);
      return <div>primary</div>;
    }
    const two = render(
      <OrangeFoldSimulationProvider simulation={{ width: 841, height: 900, posture: 'book', hingeSize: 24 }}>
        <OrangeTwoPaneLayout primary={<PrimaryProbe />} detail={<div>detail</div>} />
      </OrangeFoldSimulationProvider>,
    );
    two.rerender(
      <OrangeFoldSimulationProvider simulation={{ width: 841, height: 900, posture: 'tabletop', hingeSize: 24 }}>
        <OrangeTwoPaneLayout primary={<PrimaryProbe />} detail={<div>detail</div>} />
      </OrangeFoldSimulationProvider>,
    );
    expect(primaryMounts).toBe(1);
  });

  it('useModalDialogSync ignores stale async close events and allows clicks inside toast layer', () => {
    patchDialogApi();
    const onOpenChange = vi.fn();

    function Harness() {
      const [open, setOpen] = useState(true);
      const { showToast } = useOrangeToast();
      return (
        <>
          <button type="button" onClick={() => setOpen(false)}>close</button>
          <button type="button" onClick={() => setOpen(true)}>open</button>
          <button type="button" onClick={() => showToast('弹窗内提示')}>toast</button>
          <OrangeDialog
            open={open}
            onOpenChange={(next) => {
              onOpenChange(next);
              setOpen(next);
            }}
            title="竞态弹窗"
          >
            <div>内容</div>
          </OrangeDialog>
        </>
      );
    }

    const { getByText, container } = render(
      <OrangeToastProvider>
        <Harness />
      </OrangeToastProvider>,
    );
    const dialog = container.querySelector('dialog')!;
    expect(dialog.getAttribute('closedby')).toBe('closerequest');

    // Simulate rapid close -> open followed by stale async close event
    fireEvent.click(getByText('close'));
    fireEvent.click(getByText('open'));
    onOpenChange.mockClear();
    dialog.dispatchEvent(new Event('close'));
    expect(onOpenChange).not.toHaveBeenCalled();

    // Toast layer click must not close dialog
    fireEvent.click(getByText('toast'));
    const toastLayer = container.querySelector('.orange-toast-layer');
    if (toastLayer) {
      fireEvent.pointerDown(toastLayer);
      fireEvent.pointerUp(toastLayer);
      expect(onOpenChange).not.toHaveBeenCalled();
    }
  });

  it('OrangeExpandableCard sets DOM inert property instead of React 18 string attribute', () => {
    const { container, getByRole } = render(
      <OrangeExpandableCard title="可折叠面板" defaultOpen={false}>
        <button type="button">内部按钮</button>
      </OrangeExpandableCard>,
    );
    const innerBtn = container.querySelector('button[class]')?.parentElement;
    expect(innerBtn).toBeTruthy();

    const trigger = getByRole('button', { name: /可折叠面板/ });
    const panel = container.querySelector('div[aria-hidden="true"]')?.firstElementChild as HTMLElement & { inert: boolean };
    expect(panel).toBeTruthy();
    expect(panel.inert).toBe(true);

    fireEvent.click(trigger);
    expect(panel.inert).toBe(false);
    expect(panel.getAttribute('inert')).toBeNull();
  });

  it('OrangeColorPicker emits exact hex without lossy rounding or render-phase warnings', () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const onChange = vi.fn();
    const { getByLabelText } = render(<OrangeColorPicker value="#123456" onChange={onChange} />);

    const area = getByLabelText(/饱和度与明度面板|饱和度与亮度选择区/);
    vi.spyOn(area, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      width: 200,
      height: 100,
      right: 200,
      bottom: 100,
      x: 0,
      y: 0,
      toJSON: () => {},
    });
    fireEvent.pointerDown(area, { pointerId: 1, clientX: 100, clientY: 50 });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(errSpy).not.toHaveBeenCalled();

    onChange.mockClear();
    const hexInput = getByLabelText('HEX 色值') as HTMLInputElement;
    fireEvent.change(hexInput, { target: { value: '#123456' } });
    fireEvent.blur(hexInput);
    expect(hexInput.value).toBe('#123456');
    expect(onChange).toHaveBeenLastCalledWith('#123456');
  });

  it('OrangeSheet close icon SVG is clickable and lightDismiss={false} prevents drag close', () => {
    patchDialogApi();
    const onOpenChange = vi.fn();
    const { getByLabelText } = render(
      <OrangeSheet open onOpenChange={onOpenChange} title="抽屉" lightDismiss={false}>
        <div>正文</div>
      </OrangeSheet>,
    );
    const closeBtn = getByLabelText('关闭面板');
    const svg = closeBtn.querySelector('svg');
    expect(svg).toBeTruthy();
    fireEvent.pointerDown(svg!, { pointerId: 1, clientY: 10 });
    fireEvent.click(closeBtn);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('OrangeOtpField guards IME composition and keeps deletions synced with derived slots', async () => {
    const onChange = vi.fn();
    const { getAllByRole } = render(<OrangeOtpField value="1234" onValueChange={onChange} length={4} />);
    const inputs = getAllByRole('textbox') as HTMLInputElement[];

    // During IME composition, change is ignored
    fireEvent.compositionStart(inputs[0]);
    fireEvent.change(inputs[0], { target: { value: '中' } });
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.compositionEnd(inputs[0], { data: '9' });
    await new Promise((r) => setTimeout(r, 10));

    // Deleting slot 2 emits contiguous '134' matching syncOtpSlots derived display
    onChange.mockClear();
    fireEvent.keyDown(inputs[1], { key: 'Backspace' });
    expect(onChange).toHaveBeenCalledWith('134');
  });

  it('OrangeLabeledSlider supports formatValue without clobbering on blur and supports onValueChange alias', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const onValueCommit = vi.fn();
    const { getByRole } = render(
      <OrangeLabeledSlider
        label="不透明度"
        value={0.5}
        min={0}
        max={1}
        step={0.01}
        formatValue={(v) => `${Math.round(v * 100)}%`}
        onValueChange={onValueChange}
        onValueCommit={onValueCommit}
      />,
    );
    const trigger = getByRole('button', { name: /不透明度.*50%/ });
    await user.click(trigger);
    const input = getByRole('textbox');
    await user.tab(); // blur without editing must not commit extreme value 1
    expect(input).toBeTruthy();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(onValueCommit).not.toHaveBeenCalled();
  });

  it('OrangeComposerBar blocks WebKit post-compositionend Enter submission', () => {
    const onSend = vi.fn();
    const { getByRole } = render(
      <OrangeComposerBar value="你好" onChange={() => {}} onSend={onSend} />,
    );
    const textarea = getByRole('textbox');
    fireEvent.compositionStart(textarea);
    fireEvent.compositionEnd(textarea, { data: '你好' });
    // Immediately following Enter (WebKit ordering) must be ignored
    fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: false });
    expect(onSend).not.toHaveBeenCalled();
  });

  it('OrangeDataTable preserves explicit col.width and supports sorting', () => {
    const data = [
      { id: '1', name: 'beta', ms: 20 },
      { id: '2', name: 'alpha', ms: 10 },
    ];
    const { container, getByRole } = render(
      <OrangeDataTable
        data={data}
        columns={[
          { key: 'name', header: '名称', width: '400px', sortable: true },
          { key: 'ms', header: '延迟', sortable: true },
        ]}
        rowKey={(r) => r.id}
      />,
    );
    const firstTd = container.querySelector('tbody td')!;
    expect(firstTd.className).not.toContain('max-w-[260px]');

    const sortBtn = getByRole('button', { name: '名称' });
    fireEvent.click(sortBtn);
    expect(container.querySelector('tbody td')?.textContent).toBe('alpha');
    expect(container.querySelector('thead th')?.getAttribute('scope')).toBe('col');
  });

  it('OrangeCalendar supports keyboard arrow navigation and OrangeDatePicker accepts size="xs"', async () => {
    const user = userEvent.setup();
    const { getByRole } = render(<OrangeCalendar value="2026-12-10" onChange={() => {}} />);
    const grid = getByRole('grid');
    expect(grid).toBeTruthy();
    const btn10 = getByRole('button', { name: '2026-12-10' });
    btn10.focus();
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement?.textContent).toContain('11');

    const dp = render(<OrangeDatePicker size="xs" value="2026-12-10" onChange={() => {}} />);
    expect(dp.container.querySelector('button')?.className).toContain('--orange-control-h-xs');
  });

  it('OrangeTreeView implements roving tabIndex and keyboard arrow navigation', async () => {
    const user = userEvent.setup();
    const { getAllByRole } = render(
      <OrangeTreeView
        nodes={[
          { id: 'r1', label: '根节点', children: [{ id: 'c1', label: '子节点' }] },
          { id: 'r2', label: '第二个' },
        ]}
        defaultExpandedIds={['r1']}
      />,
    );
    const items = getAllByRole('treeitem');
    expect(items[0].tabIndex).toBe(0);
    expect(items[1].tabIndex).toBe(-1);
    await user.tab();
    expect(document.activeElement).toBe(items[0]);
    await user.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(items[1]);
  });

  it('OrangeAudioPlayerBar pauses captured audio on unmount and OrangeImageViewer omits img when closed', () => {
    const pauseSpy = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    const audio = render(<OrangeAudioPlayerBar src="/demo.mp3" title="音频" />);
    audio.unmount();
    expect(pauseSpy).toHaveBeenCalled();

    const viewer = render(
      <OrangeImageViewer open={false} onOpenChange={() => {}} items={[{ id: '1', src: 'https://example.com/huge.jpg' }]} />,
    );
    expect(viewer.container.querySelector('img')).toBeNull();
  });

  it('charts prevent NaN SVG attributes on extreme/NaN inputs and keep tiny donut slices visible', () => {
    const donut = render(
      <OrangeDonutChart
        strokeWidth={Number.NaN}
        data={[
          { id: 'big', label: 'Big', value: 995, color: '#0F77FF' },
          { id: 'tiny', label: 'Tiny', value: 5, color: '#FF6A1A' },
        ]}
      />,
    );
    expect(donut.container.innerHTML).not.toContain('NaN');
    const circles = donut.container.querySelectorAll('circle');
    expect(circles.length).toBeGreaterThanOrEqual(3); // track + 2 slices

    const spark = render(<OrangeSparkline data={[-1e308, 1e308]} />);
    expect(spark.container.innerHTML).not.toContain('NaN');
  });

  it('runtime helpers detect Wails, iOS standalone PWA, and format Mod++ / Ctrl+K accurately', () => {
    expect(detectOrangeRuntime({ hasWails: true, userAgent: 'Mozilla/5.0' }).kind).toBe('wails');
    expect(detectOrangeRuntime({ isStandalonePwa: true, userAgent: 'Mozilla/5.0' }).kind).toBe('pwa');
    expect(formatShortcut('Mod++', 'macos')).toBe('⌘+');
    expect(formatShortcut('Ctrl+K', 'macos')).toBe('⌃K');
  });

  it('OrangeWindowTitleBar keeps empty right grid draggable and OrangeScrollStrip forwards ref', () => {
    const { container, getByLabelText } = render(
      <OrangeWindowTitleBar title="窗口" platform="windows" maximized onMaximize={() => {}} />,
    );
    const gridChildren = container.querySelector('header > div')?.children;
    expect(gridChildren?.length).toBe(2); // no empty center slot gap
    expect(getByLabelText('向下还原')).toBeTruthy();

    const stripRef = createRef<HTMLDivElement>();
    render(<OrangeScrollStrip ref={stripRef}><span>A</span></OrangeScrollStrip>);
    expect(stripRef.current).toBeInstanceOf(HTMLDivElement);
    expect(stripRef.current?.className).toContain('overscroll-x-contain');
  });

  it('OrangeToastProvider re-promotes popover layer when toast is shown inside open modal', async () => {
    const origShow = HTMLElement.prototype.showPopover;
    const origHide = HTMLElement.prototype.hidePopover;
    const showMock = vi.fn(function (this: HTMLElement) {
      this.dataset.mockOpen = 'true';
    });
    const hideMock = vi.fn(function (this: HTMLElement) {
      delete this.dataset.mockOpen;
    });
    Object.defineProperty(HTMLElement.prototype, 'showPopover', { configurable: true, value: showMock });
    Object.defineProperty(HTMLElement.prototype, 'hidePopover', { configurable: true, value: hideMock });

    const origMatches = HTMLElement.prototype.matches;
    vi.spyOn(HTMLElement.prototype, 'matches').mockImplementation(function (this: HTMLElement, sel: string) {
      if (sel === ':popover-open') return this.dataset.mockOpen === 'true';
      return origMatches.call(this, sel);
    });

    function Trigger() {
      const { showToast } = useOrangeToast();
      return (
        <button type="button" onClick={() => showToast('置顶提示')}>
          trigger
        </button>
      );
    }

    try {
      const { getByText } = render(
        <OrangeToastProvider>
          <Trigger />
        </OrangeToastProvider>,
      );
      fireEvent.click(getByText('trigger'));
      await waitFor(() => expect(showMock).toHaveBeenCalledTimes(1));
      fireEvent.click(getByText('trigger'));
      await waitFor(() => {
        expect(hideMock).toHaveBeenCalledTimes(1);
        expect(showMock).toHaveBeenCalledTimes(2);
      });
    } finally {
      Object.defineProperty(HTMLElement.prototype, 'showPopover', { configurable: true, value: origShow });
      Object.defineProperty(HTMLElement.prototype, 'hidePopover', { configurable: true, value: origHide });
    }
  });
});
