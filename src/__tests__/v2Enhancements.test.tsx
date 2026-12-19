// @vitest-environment happy-dom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  OrangeChip,
  OrangeLabeledSlider,
  OrangeScrollStrip,
  OrangeSearchBar,
  OrangeSegmentedTabs,
  OrangeSplitButton,
  OrangeSwitch,
  OrangeTextField,
  OrangeThemeProvider,
  OrangeToastProvider,
  classifyOrangeWindow,
  orangeToast,
} from '../index.js';

describe('orange-ui-web 2.0 upstream enhancements', () => {
  it('classifyOrangeWindow derives orientation, heightClass, and posture split rules', () => {
    const foldPortrait = classifyOrangeWindow(813, 881);
    expect(foldPortrait.orientation).toBe('portrait');
    expect(foldPortrait.isLandscapeSplit).toBe(false);
    expect(foldPortrait.isWideBottom).toBe(true);
    expect(foldPortrait.isCompactLandscape).toBe(false);

    const tabletPortrait = classifyOrangeWindow(768, 1024);
    expect(tabletPortrait.isLandscapeSplit).toBe(false);
    expect(tabletPortrait.isWideBottom).toBe(true);
    expect(tabletPortrait.heightClass).toBe('expanded');

    const phoneLand = classifyOrangeWindow(667, 375);
    expect(phoneLand.orientation).toBe('landscape');
    expect(phoneLand.heightClass).toBe('compact');
    expect(phoneLand.isCompactHeight).toBe(true);
    expect(phoneLand.isLandscapeSplit).toBe(true);
    expect(phoneLand.isCompactLandscape).toBe(true);

    const narrow = classifyOrangeWindow(480, 390);
    expect(narrow.isLandscapeSplit).toBe(false);
    expect(narrow.isWideBottom).toBe(false);

    const fineHalfScreen = classifyOrangeWindow(760, 950, { pointerType: 'fine' });
    expect(fineHalfScreen.pointerType).toBe('fine');
    expect(fineHalfScreen.isLandscapeSplit).toBe(true);
    expect(fineHalfScreen.isWideBottom).toBe(false);

    const fineNarrow = classifyOrangeWindow(620, 900, { pointerType: 'fine' });
    expect(fineNarrow.isLandscapeSplit).toBe(false);
    expect(fineNarrow.isWideBottom).toBe(true);

    const tabletDefault = classifyOrangeWindow(768, 1024);
    expect(tabletDefault.pointerType).toBe('coarse');
    expect(tabletDefault.isLandscapeSplit).toBe(false);
    expect(tabletDefault.isWideBottom).toBe(true);
  });

  it('supports OrangeSegmentedTabs fullWidth=false and modifiedDot', () => {
    const onChange = vi.fn();
    render(
      <OrangeSegmentedTabs
        value="a"
        onValueChange={onChange}
        fullWidth={false}
        size="xs"
        options={[
          { value: 'a', label: '纯拼' },
          { value: 'b', label: '模板', modifiedDot: true },
          { value: 'c', label: '长图' },
        ]}
      />,
    );
    const list = screen.getByRole('tablist');
    expect(list.className).toContain('w-auto');
    expect(list.className).not.toContain('w-full');
    const modTab = screen.getByRole('tab', { name: '模板' });
    expect(modTab.querySelector('[aria-hidden="true"]')).not.toBeNull();
  });

  it('supports OrangeSwitch label prop', () => {
    const onChange = vi.fn();
    render(<OrangeSwitch label="自动校色" checked={false} onCheckedChange={onChange} />);
    const sw = screen.getByRole('switch', { name: '自动校色' });
    fireEvent.click(sw);
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('renders OrangeChip solid variant and accessible separate dismiss button', () => {
    const onClick = vi.fn();
    const onDismiss = vi.fn();
    render(
      <OrangeChip
        label="复古胶片"
        selected
        variant="solid"
        onClick={onClick}
        onDismiss={onDismiss}
        dismissLabel="移除复古胶片"
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: '复古胶片' }));
    expect(onClick).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: '移除复古胶片' }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('supports OrangeSplitButton pill shape, leadingIcon, and secondary clickable during loading', () => {
    const onPrimary = vi.fn();
    const onSecondary = vi.fn();
    render(
      <OrangeSplitButton
        text="导出"
        shape="pill"
        loading
        loadingText="导出中"
        onPrimaryClick={onPrimary}
        onSecondaryClick={onSecondary}
        secondaryLabel="导出设置"
      />,
    );
    const secondary = screen.getByRole('button', { name: '导出设置' });
    expect(secondary.hasAttribute('disabled')).toBe(false);
    fireEvent.click(secondary);
    expect(onSecondary).toHaveBeenCalledTimes(1);
    expect(onPrimary).not.toHaveBeenCalled();
  });

  it('renders OrangeLabeledSlider inline mode and resets on button click', () => {
    const onChange = vi.fn();
    const onCommit = vi.fn();
    render(
      <OrangeLabeledSlider
        label="曝光"
        layout="inline"
        value={0.5}
        min={-1}
        max={1}
        step={0.05}
        defaultValue={0}
        onChange={onChange}
        onCommit={onCommit}
      />,
    );
    expect(screen.getByText('+50')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '复位曝光' }));
    expect(onChange).toHaveBeenCalledWith(0);
    expect(onCommit).toHaveBeenCalledWith(0);
  });

  it('supports OrangeLabeledSlider direct numeric input, clamping, escape cancel, and custom parseValue', () => {
    const onChange = vi.fn();
    const onCommit = vi.fn();
    const { rerender } = render(
      <OrangeLabeledSlider
        label="对比度"
        layout="inline"
        value={0}
        min={-1}
        max={1}
        step={0.01}
        onChange={onChange}
        onCommit={onCommit}
      />,
    );

    // Percent input: 50 -> 0.5
    fireEvent.click(screen.getByRole('button', { name: /对比度当前值/ }));
    const input = screen.getByRole('textbox', { name: '输入对比度数值' });
    fireEvent.change(input, { target: { value: '50' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange).toHaveBeenLastCalledWith(0.5);
    expect(onCommit).toHaveBeenLastCalledWith(0.5);

    // Out-of-bounds clamp: 250 -> 1
    fireEvent.click(screen.getByRole('button', { name: /对比度当前值/ }));
    const input2 = screen.getByRole('textbox', { name: '输入对比度数值' });
    fireEvent.change(input2, { target: { value: '250' } });
    fireEvent.keyDown(input2, { key: 'Enter' });
    expect(onChange).toHaveBeenLastCalledWith(1);
    expect(onCommit).toHaveBeenLastCalledWith(1);

    // Escape cancels without committing
    const prevCalls = onCommit.mock.calls.length;
    fireEvent.click(screen.getByRole('button', { name: /对比度当前值/ }));
    const input3 = screen.getByRole('textbox', { name: '输入对比度数值' });
    fireEvent.change(input3, { target: { value: '-80' } });
    fireEvent.keyDown(input3, { key: 'Escape' });
    expect(onCommit.mock.calls.length).toBe(prevCalls);

    // Custom parseValue (EV -2..2): "0.5" -> 0.5
    rerender(
      <OrangeLabeledSlider
        label="曝光"
        layout="inline"
        value={0}
        min={-2}
        max={2}
        step={0.01}
        formatValue={(v) => `${v > 0 ? '+' : ''}${v.toFixed(2)} EV`}
        parseValue={(raw) => {
          const n = Number.parseFloat(raw.replace(/\s*ev$/i, ''));
          return Number.isFinite(n) ? n : null;
        }}
        onChange={onChange}
        onCommit={onCommit}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /曝光当前值/ }));
    const evInput = screen.getByRole('textbox', { name: '输入曝光数值' });
    fireEvent.change(evInput, { target: { value: '0.5' } });
    fireEvent.keyDown(evInput, { key: 'Enter' });
    expect(onChange).toHaveBeenLastCalledWith(0.5);
    expect(onCommit).toHaveBeenLastCalledWith(0.5);
  });

  it('supports imperative orangeToast emitter inside OrangeToastProvider', () => {
    render(
      <OrangeThemeProvider applyToRoot={false}>
        <OrangeToastProvider>
          <div />
        </OrangeToastProvider>
      </OrangeThemeProvider>,
    );
    act(() => {
      orangeToast.show('已导出照片', { tone: 'success' });
    });
    expect(screen.getByText('已导出照片')).toBeTruthy();
    act(() => {
      orangeToast.clear();
    });
  });

  it('supports xs bordered inputs and OrangeScrollStrip', () => {
    const onText = vi.fn();
    const onSearch = vi.fn();
    render(
      <OrangeScrollStrip data-testid="strip">
        <OrangeTextField size="xs" bordered value="水印" onChange={onText} aria-label="水印" />
        <OrangeSearchBar size="xs" bordered value="" onChange={onSearch} placeholder="搜索" />
      </OrangeScrollStrip>,
    );
    expect(screen.getByTestId('strip').className).toContain('orange-no-scrollbar');
    expect(screen.getByLabelText('水印').className).toContain('text-[12px]');
    expect(screen.getByPlaceholderText('搜索').className).toContain('text-[12px]');
  });
});
