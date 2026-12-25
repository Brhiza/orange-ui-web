// @vitest-environment happy-dom
import { useState } from 'react';
import { render, fireEvent, act, cleanup, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  OrangeAdaptiveColumns,
  OrangeAdaptiveScaffold,
  OrangeAudioPlayerBar,
  OrangeAvatar,
  OrangeBarChart,
  OrangeColorPicker,
  OrangeCommandPalette,
  OrangeDialog,
  OrangeDonutChart,
  OrangeFileDropzone,
  OrangeFileTile,
  OrangeGauge,
  OrangeGlassSurface,
  OrangeMetricRing,
  OrangeNoticeBar,
  OrangeOtpField,
  OrangeProgress,
  OrangeSelect,
  OrangeSlider,
  OrangeSparkline,
  OrangeStepper,
  OrangeSwitch,
  OrangeTagInput,
  OrangeTextField,
  OrangeThemeProvider,
  OrangeToastProvider,
  OrangeTooltip,
  OrangeTooltipProvider,
  accumulateNavScroll,
  clampStepValue,
  detectOS,
  distributeMasonryColumns,
  getAvatarInitials,
  normalizeTagList,
  useOrangeToast,
} from '../index';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('P0/P1 regression tests', () => {
  it('OrangeSlider lets keyboard users escape bipolarCenter detent while keeping pointer detent', () => {
    function Harness() {
      const [val, setVal] = useState(0);
      return (
        <OrangeSlider
          value={val}
          min={-100}
          max={100}
          step={1}
          bipolarCenter={0}
          detentFraction={0.025}
          onValueChange={setVal}
          aria-label="曝光补偿"
        />
      );
    }
    render(<Harness />);
    const thumb = screen.getByRole('slider', { name: '曝光补偿' });
    expect(thumb.getAttribute('aria-valuenow')).toBe('0');
    fireEvent.keyDown(thumb, { key: 'ArrowRight' });
    expect(thumb.getAttribute('aria-valuenow')).toBe('1');
  });

  it('OrangeSelect displays placeholder when value="" and no option has empty value', () => {
    render(
      <OrangeSelect
        value=""
        onValueChange={() => {}}
        placeholder="请选择节点"
        aria-label="节点"
        options={[
          { value: 'sh', label: '上海' },
          { value: 'hk', label: '香港' },
        ]}
      />,
    );
    expect(screen.getByText('请选择节点')).toBeTruthy();
  });

  it('OrangeSelect searchable mode exposes combobox ARIA and keyboard selection', () => {
    const onChange = vi.fn();
    render(
      <OrangeSelect
        value="opt-0"
        onValueChange={onChange}
        aria-label="长列表"
        options={Array.from({ length: 12 }, (_, i) => ({
          value: `opt-${i}`,
          label: `节点 ${i}`,
        }))}
      />,
    );
    const trigger = screen.getByRole('combobox', { name: '长列表' });
    fireEvent.click(trigger);
    const search = screen.getByRole('searchbox');
    expect(screen.getByRole('listbox')).toBeTruthy();
    fireEvent.keyDown(search, { key: 'ArrowDown' });
    fireEvent.keyDown(search, { key: 'Enter' });
    expect(onChange).toHaveBeenCalledWith('opt-1');
  });

  it('OrangeAudioPlayerBar does not reset playback progress or pause when switching rate', () => {
    vi.useFakeTimers();
    const { getByRole, getByText } = render(
      <OrangeAudioPlayerBar title="测试音频" durationSeconds={60} />,
    );
    fireEvent.click(getByRole('button', { name: '播放' }));
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(getByText(/00:03 \/ 01:00/)).toBeTruthy();
    fireEvent.click(getByRole('button', { name: '切换倍速' }));
    expect(getByText('1.25x')).toBeTruthy();
    expect(getByText(/00:03 \/ 01:00/)).toBeTruthy();
    expect(getByRole('button', { name: '暂停' })).toBeTruthy();
  });

  it('OrangeColorPicker preserves hue when dragged to black or white', () => {
    function Harness() {
      const [hex, setHex] = useState('#0F77FF');
      return <OrangeColorPicker value={hex} onChange={setHex} />;
    }
    const { getByRole } = render(<Harness />);
    const hueInput = getByRole('slider', { name: '色相' }) as HTMLInputElement;
    const origHue = Number(hueInput.value);
    expect(origHue).toBeGreaterThan(180);

    const panel = getByRole('slider', { name: /饱和度与明度面板/ });
    Object.defineProperty(panel, 'getBoundingClientRect', {
      value: () => ({ left: 0, top: 0, width: 100, height: 100, right: 100, bottom: 100 }),
    });
    fireEvent.pointerDown(panel, { button: 0, pointerType: 'mouse', clientX: 0, clientY: 100 });
    expect(Number(hueInput.value)).toBe(origHue);
  });

  it('OrangeFileDropzone enforces accept and multiple on drag-and-drop and calls onReject', () => {
    const onFiles = vi.fn();
    const onReject = vi.fn();
    const { getByRole } = render(
      <OrangeFileDropzone
        accept=".png,image/jpeg"
        multiple={false}
        onFiles={onFiles}
        onReject={onReject}
      />,
    );
    const zone = getByRole('button');
    const txt = new File(['hello'], 'notes.txt', { type: 'text/plain' });
    const img1 = new File(['a'], 'a.png', { type: 'image/png' });
    const img2 = new File(['b'], 'b.jpg', { type: 'image/jpeg' });
    fireEvent.drop(zone, {
      dataTransfer: { files: [txt, img1, img2] },
    });
    expect(onFiles).toHaveBeenCalledTimes(1);
    expect(onFiles.mock.calls[0][0]).toEqual([img1]);
    expect(onReject).toHaveBeenCalledTimes(2);
  });

  it('OrangeFileTile does not use filename as extension badge for extensionless files', () => {
    const { queryByText } = render(<OrangeFileTile name="Makefile" sizeText="1 KB" status="error" />);
    expect(queryByText('MAKE')).toBeNull();
  });

  it('OrangeStepper suppresses post-hold click and ignores right-click hold', () => {
    vi.useFakeTimers();
    const onChange = vi.fn();
    const { getByRole } = render(<OrangeStepper value={5} min={0} max={20} onValueChange={onChange} />);
    const inc = getByRole('button', { name: '增加' });

    fireEvent.pointerDown(inc, { button: 2, pointerType: 'mouse', pointerId: 1 });
    act(() => {
      vi.advanceTimersByTime(600);
    });
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.pointerDown(inc, { button: 0, pointerType: 'mouse', pointerId: 2 });
    act(() => {
      vi.advanceTimersByTime(460);
    });
    const callsAfterHold = onChange.mock.calls.length;
    expect(callsAfterHold).toBeGreaterThanOrEqual(1);
    fireEvent.pointerUp(inc);
    fireEvent.click(inc);
    expect(onChange.mock.calls.length).toBe(callsAfterHold);
  });

  it('OrangeOtpField supports multi-char SMS autofill on first slot', () => {
    const onComplete = vi.fn();
    function Harness() {
      const [val, setVal] = useState('');
      return <OrangeOtpField value={val} onValueChange={setVal} length={6} onComplete={onComplete} />;
    }
    const { getByLabelText } = render(<Harness />);
    fireEvent.change(getByLabelText('第 1 位验证码'), { target: { value: '482910' } });
    expect(onComplete).toHaveBeenCalledWith('482910');
    expect((getByLabelText('第 6 位验证码') as HTMLInputElement).value).toBe('0');
  });

  it('OrangeTagInput ignores IME Enter and avoids duplicate callbacks', () => {
    const onTagsChange = vi.fn();
    const { getByRole } = render(<OrangeTagInput tags={['a']} onTagsChange={onTagsChange} />);
    const input = getByRole('textbox');
    fireEvent.change(input, { target: { value: 'pin' } });
    fireEvent.keyDown(input, { key: 'Enter', isComposing: true });
    expect(onTagsChange).not.toHaveBeenCalled();

    const same = ['a'];
    expect(normalizeTagList(same, 'a')).toBe(same);
  });

  it('OrangeTextField hides clear button when disabled or readOnly', () => {
    const { queryByRole, rerender } = render(
      <OrangeTextField value="hello" disabled onChange={() => {}} />,
    );
    expect(queryByRole('button', { name: '清空' })).toBeNull();
    rerender(<OrangeTextField value="hello" readOnly onChange={() => {}} />);
    expect(queryByRole('button', { name: '清空' })).toBeNull();
  });

  it('OrangeCommandPalette ignores Shift+Mod+K and IME Enter', () => {
    const onOpenChange = vi.fn();
    const onSelect = vi.fn();
    const { getByRole } = render(
      <OrangeCommandPalette
        open
        onOpenChange={onOpenChange}
        items={[{ id: '1', label: '测试命令', onSelect }]}
      />,
    );
    fireEvent.keyDown(window, { key: 'k', metaKey: true, shiftKey: true });
    expect(onOpenChange).not.toHaveBeenCalled();

    const input = getByRole('combobox');
    fireEvent.keyDown(input, { key: 'Enter', isComposing: true });
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('OrangeToastProvider exposes dismissToast/clearToasts and supports persistent toasts', () => {
    function Harness() {
      const { showToast, dismissToast, clearToasts } = useOrangeToast();
      return (
        <div>
          <button
            type="button"
            onClick={() => {
              const id = showToast('常驻消息', { tone: 'destructive', durationMs: 0 });
              (window as unknown as Record<string, number>).__lastToastId = id;
            }}
          >
            show
          </button>
          <button
            type="button"
            onClick={() => dismissToast((window as unknown as Record<string, number>).__lastToastId)}
          >
            dismiss
          </button>
          <button type="button" onClick={clearToasts}>
            clear
          </button>
        </div>
      );
    }
    const { getByText, queryByText } = render(
      <OrangeThemeProvider mode="light">
        <OrangeToastProvider>
          <Harness />
        </OrangeToastProvider>
      </OrangeThemeProvider>,
    );
    fireEvent.click(getByText('show'));
    expect(getByText('常驻消息')).toBeTruthy();
    fireEvent.click(getByText('dismiss'));
    expect(queryByText('常驻消息')).toBeNull();
  });

  it('charts, progress, and sparkline guard NaN, zero, and tiny dimensions', () => {
    const { container } = render(
      <>
        <OrangeProgress value={Number.NaN} showValue />
        <OrangeProgress variant="circular" value={Number.NaN} size={6} showValue />
        <OrangeBarChart data={[{ id: '1', label: 'a', value: Number.NaN }, { id: '2', label: 'b', value: 0.5 }]} />
        <OrangeDonutChart data={[{ id: '1', label: '零', value: 0, color: '#0F77FF' }]} size={10} />
        <OrangeGauge value={Number.NaN} size={12} />
        <OrangeMetricRing rings={[{ id: 'r1', label: '1', value: Number.NaN, max: 0, color: '#000' }]} size={40} />
        <OrangeSparkline data={[5, 5, 5, Number.NaN]} width={2} height={2} />
      </>,
    );
    expect(container.innerHTML).not.toContain('NaN');
    expect(container.innerHTML).not.toMatch(/r="-/);
  });

  it('helper edge cases: clampStepValue, getAvatarInitials, detectOS iPadOS, Avatar root rounding', () => {
    expect(clampStepValue(Number.NaN, 0.25, 10, 1)).toBe(0.25);
    expect(clampStepValue(0.0000002, 0, 1, 1e-7)).toBe(0.0000002);
    expect(getAvatarInitials('Alice 张')).toBe('张');
    expect(getAvatarInitials('云中也恣意^0^')).toBe('恣意');
    expect(getAvatarInitials('霖霖(^O^)')).toBe('霖霖');
    expect(getAvatarInitials('文山🌻')).toBe('文山');
    expect(getAvatarInitials('*i')).toBe('I');
    expect(getAvatarInitials('😀👍')).toBe('😀👍');
    expect(detectOS('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5)).toBe('ios');

    const { container } = render(<OrangeAvatar name="林一" className="ring-2" />);
    expect(container.firstElementChild?.className).toContain('rounded-full');
  });

  it('OrangeDialog does not close when clicking a portaled child outside dialog bounds', () => {
    const proto = HTMLDialogElement.prototype as HTMLDialogElement & {
      showModal?: () => void;
      close?: () => void;
    };
    const origShow = proto.showModal;
    const origClose = proto.close;
    const origClosedBy = Object.getOwnPropertyDescriptor(proto, 'closedBy');
    delete (proto as unknown as Record<string, unknown>).closedBy;
    proto.showModal = function () {
      this.setAttribute('open', '');
    };
    proto.close = function () {
      this.removeAttribute('open');
      this.dispatchEvent(new Event('close'));
    };

    try {
      const onOpenChange = vi.fn();
      const { getByRole, getByText } = render(
        <OrangeDialog open onOpenChange={onOpenChange} title="弹窗">
          <button type="button">内部弹窗选项</button>
        </OrangeDialog>,
      );
      const dialog = getByRole('dialog');
      Object.defineProperty(dialog, 'getBoundingClientRect', {
        value: () => ({ left: 100, top: 100, right: 300, bottom: 300, width: 200, height: 200 }),
      });
      // Simulate a portaled popup item rendered outside the dialog's bounding box
      const optionBtn = getByText('内部弹窗选项');
      fireEvent.pointerDown(optionBtn, { clientX: 500, clientY: 500 });
      fireEvent.pointerUp(optionBtn, { clientX: 500, clientY: 500 });
      expect(onOpenChange).not.toHaveBeenCalled();

      // Simulate an actual backdrop click on the <dialog> element outside its rect
      fireEvent.pointerDown(dialog, { clientX: 20, clientY: 20 });
      fireEvent.pointerUp(dialog, { clientX: 20, clientY: 20 });
      expect(onOpenChange).toHaveBeenCalledWith(false);
    } finally {
      proto.showModal = origShow;
      proto.close = origClose;
      if (origClosedBy) Object.defineProperty(proto, 'closedBy', origClosedBy);
    }
  });

  it('accumulateNavScroll accumulates smooth deltas and resets on direction reversal', () => {
    let state = accumulateNavScroll(0, 20);
    expect(state.action).toBeNull();
    state = accumulateNavScroll(state.nextAcc, 20);
    expect(state.action).toBeNull();
    // Reverse resets accumulator
    state = accumulateNavScroll(state.nextAcc, -10);
    expect(state.nextAcc).toBe(-10);
    // Downward 20+20+20 >= 56 collapses
    state = accumulateNavScroll(0, 20);
    state = accumulateNavScroll(state.nextAcc, 20);
    state = accumulateNavScroll(state.nextAcc, 20);
    expect(state.action).toBe('collapse');
    // Upward 15+15 >= 28 expands
    state = accumulateNavScroll(0, -15);
    state = accumulateNavScroll(state.nextAcc, -15);
    expect(state.action).toBe('expand');
  });

  it('OrangeGlassSurface supports real < natural < soft increasing blur and ignores touch spotlight', () => {
    const { getByText } = render(
      <>
        <OrangeGlassSurface level="L1" tier="real">real-g</OrangeGlassSurface>
        <OrangeGlassSurface level="L1" tier="natural">natural-g</OrangeGlassSurface>
        <OrangeGlassSurface level="L1" tier="soft" interactiveLight>soft-g</OrangeGlassSurface>
      </>,
    );
    const bReal = parseInt(getByText('real-g').style.getPropertyValue('--orange-glass-blur'), 10);
    const bNat = parseInt(getByText('natural-g').style.getPropertyValue('--orange-glass-blur'), 10);
    const bSoft = parseInt(getByText('soft-g').style.getPropertyValue('--orange-glass-blur'), 10);
    expect(bReal).toBeLessThan(bNat);
    expect(bNat).toBeLessThan(bSoft);

    const softEl = getByText('soft-g');
    fireEvent.pointerMove(softEl, { pointerType: 'touch', clientX: 10, clientY: 10 });
    expect(softEl.style.getPropertyValue('--orange-spot-opacity')).toBe('');
  });

  it('OrangeSwitch uses OriginOS 7 ringed-thumb structure and OrangeNoticeBar avoids duplicate marquee without overflow', () => {
    const { container, getAllByText } = render(
      <>
        <OrangeSwitch checked onCheckedChange={() => {}} aria-label="环形开关" />
        <OrangeNoticeBar text="短公告测试" marquee />
      </>,
    );
    const thumb = container.querySelector('.orange-switch-thumb');
    expect(thumb).toBeTruthy();
    expect(thumb?.className).toContain('border-[2.5px]');
    // Short text without layout overflow renders visible single copy (probe is invisible)
    expect(container.querySelector('.orange-marquee-track')).toBeNull();
    expect(getAllByText('短公告测试').length).toBeGreaterThanOrEqual(1);
  });

  it('OrangeToastProvider respects responsive auto placement and OrangeTooltip renders cleanly', () => {
    const { container, getByText } = render(
      <OrangeTooltipProvider>
        <OrangeToastProvider placement="auto">
          <OrangeTooltip content="提示文案">
            <button type="button">触发按钮</button>
          </OrangeTooltip>
        </OrangeToastProvider>
      </OrangeTooltipProvider>,
    );
    expect(getByText('触发按钮')).toBeTruthy();
    const layer = container.querySelector('[data-placement]');
    expect(['top-end', 'bottom-center']).toContain(layer?.getAttribute('data-placement'));
  });

  it('OrangeAdaptiveScaffold keeps desktop sidebar full viewport height when not contained', () => {
    const items = [
      { id: 'home', label: '总览', icon: () => <span>H</span> },
    ];
    const { container, rerender } = render(
      <OrangeAdaptiveScaffold items={items} selectedId="home" onSelect={() => {}} simulatedWidth={1280}>
        <div>短内容</div>
      </OrangeAdaptiveScaffold>,
    );
    const root = container.firstElementChild as HTMLElement;
    const aside = container.querySelector('aside') as HTMLElement;
    expect(root.className).toContain('min-h-[100dvh]');
    expect(aside.className).toContain('h-[100dvh]');

    rerender(
      <OrangeAdaptiveScaffold items={items} selectedId="home" onSelect={() => {}} simulatedWidth={1280} contained>
        <div>短内容</div>
      </OrangeAdaptiveScaffold>,
    );
    expect((container.firstElementChild as HTMLElement).className).not.toContain('min-h-[100dvh]');
    expect((container.querySelector('aside') as HTMLElement).className).not.toContain('h-[100dvh]');
  });

  it('distributeMasonryColumns and OrangeAdaptiveColumns masonry balance columns cleanly', () => {
    expect(distributeMasonryColumns(['a', 'b', 'c', 'd', 'e'], 3)).toEqual([
      ['a', 'd'],
      ['b', 'e'],
      ['c'],
    ]);
    const weights = [3, 1, 1, 1, 1];
    expect(distributeMasonryColumns(['a', 'b', 'c', 'd', 'e'], 3, (i) => weights[i])).toEqual([
      ['a'],
      ['b', 'd'],
      ['c', 'e'],
    ]);
    expect(distributeMasonryColumns(['a', 'b'], 1)).toEqual([['a', 'b']]);

    const { container, getByText } = render(
      <OrangeAdaptiveColumns masonry simulatedWidth={1280} desktopColumns={3} gap={10}>
        <div>c1</div>
        <div>c2</div>
        <div>c3</div>
        <div>c4</div>
      </OrangeAdaptiveColumns>,
    );
    const cols = container.querySelectorAll('[data-orange-masonry-col]');
    expect(cols.length).toBe(3);
    expect(getByText('c4')).toBeTruthy();
  });
});
