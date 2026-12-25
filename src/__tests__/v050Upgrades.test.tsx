// @vitest-environment happy-dom
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  OrangeAdaptiveColumns,
  OrangeDataTable,
  OrangeDialog,
  OrangeFileDropzone,
  OrangeFoldSimulationProvider,
  OrangeMetricCard,
  OrangeSegmentedTabs,
  OrangeSheet,
  OrangeThemeProvider,
  darkOrangeColorScheme,
} from '../index.js';

function withTheme(node: React.ReactElement) {
  return <OrangeThemeProvider mode="dark">{node}</OrangeThemeProvider>;
}

describe('v0.5.0 upgrades', () => {
  it('OrangeDataTable renders renderMobileItem in list container with pagination on narrow view', () => {
    const rows = Array.from({ length: 25 }, (_, i) => ({
      id: `r${i + 1}`,
      title: `项目 ${i + 1}`,
      amount: (i + 1) * 10,
    }));

    const { container } = render(
      withTheme(
        <OrangeDataTable
          data={rows}
          rowKey={(r) => r.id}
          mobileContainer="list"
          mobileBreakpoint={2000}
          defaultPageSize={10}
          renderMobileItem={(r) => <div data-testid="mobile-row">{r.title}</div>}
          columns={[
            { key: 'title', header: '标题' },
            { key: 'amount', header: '金额' },
          ]}
        />,
      ),
    );

    const rendered = screen.getAllByTestId('mobile-row');
    expect(rendered).toHaveLength(10);
    expect(container.querySelector('.divide-y')).not.toBeNull();
    expect(rendered[0].textContent).toBe('项目 1');
    expect(screen.getByRole('button', { name: '第 2 页' })).toBeTruthy();
  });

  it('OrangeFileDropzone supports layout="bar", auto on phone, and non-bubbling trailingAction', () => {
    const onTrailing = vi.fn();
    const { container } = render(
      withTheme(
        <OrangeFoldSimulationProvider simulation={{ width: 390, height: 844, posture: 'flat' }}>
          <OrangeFileDropzone
            layout="auto"
            compactLabel="选择证书"
            onFiles={vi.fn()}
            preview={<span data-testid="thumb">图</span>}
            trailingAction={
              <button type="button" onClick={onTrailing}>
                AI 识图
              </button>
            }
          />
        </OrangeFoldSimulationProvider>,
      ),
    );

    expect(container.querySelector('[data-orange-dropzone-layout="bar"]')).not.toBeNull();
    expect(screen.getByTestId('thumb')).toBeTruthy();
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const clickSpy = vi.spyOn(input, 'click');
    fireEvent.click(screen.getByRole('button', { name: 'AI 识图' }));
    expect(onTrailing).toHaveBeenCalledTimes(1);
    expect(clickSpy).not.toHaveBeenCalled();
  });

  it('OrangeSegmentedTabs uses high-contrast segmented semantic variables', () => {
    const { container } = render(
      withTheme(
        <OrangeSegmentedTabs
          value="a"
          options={[
            { value: 'a', label: '赞赏' },
            { value: 'b', label: '微信' },
          ]}
        />,
      ),
    );
    const tablist = container.querySelector('[role="tablist"]');
    expect(tablist?.className).toContain('--orange-segmented-track');
    expect(container.innerHTML).toContain('--orange-segmented-pill');

    // Verify dark-mode segmented pill contrast over track on OLED card (#1C1C1E) >= 2.2:1 and text >= 4.5:1
    const dark = darkOrangeColorScheme();
    const parseHex = (h: string) => {
      const n = Number.parseInt(h.replace('#', ''), 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    };
    const lum = ([r, g, b]: number[]) => {
      const c = [r, g, b].map((v) => {
        const s = v / 255;
        return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    };
    const ratio = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const card = parseHex(dark.cardSurface);
    const trackOnCard = card.map((v) => Math.round(v * (1 - 0.06) + 255 * 0.06));
    const pill = parseHex(dark.segmentedPill);
    const textOnPill = pill.map((v) => Math.round(v * (1 - 0.9) + 255 * 0.9));
    expect(ratio(lum(pill), lum(trackOnCard))).toBeGreaterThanOrEqual(2.2);
    expect(ratio(lum(textOnPill), lum(pill))).toBeGreaterThanOrEqual(4.5);
  });

  it('OrangeMetricCard renders compact horizontal layout and primary tone', () => {
    const { container } = render(
      withTheme(
        <OrangeMetricCard
          density="compact"
          valueTone="primary"
          label="累计赞赏"
          value="¥15,082.46"
        />,
      ),
    );
    const card = container.firstElementChild?.firstElementChild as HTMLElement;
    expect(card.className).toContain('flex-row');
    expect(card.innerHTML).toContain('text-[var(--orange-primary)]');
    expect(screen.getByText('¥15,082.46')).toBeTruthy();
  });

  it('OrangeAdaptiveColumns applies equalHeight and window breakpointMode', () => {
    const { container } = render(
      withTheme(
        <OrangeFoldSimulationProvider simulation={{ width: 841, height: 760, posture: 'flat' }}>
          <OrangeAdaptiveColumns
            breakpointMode="window"
            equalHeight
            compactColumns={1}
            foldColumns={2}
            desktopColumns={3}
          >
            <div>A</div>
            <div>B</div>
          </OrangeAdaptiveColumns>
        </OrangeFoldSimulationProvider>,
      ),
    );
    const grid = container.querySelector('[data-orange-breakpoint-mode="window"]') as HTMLElement;
    expect(grid).not.toBeNull();
    expect(grid.style.gridTemplateColumns).toBe('repeat(2, minmax(0, 1fr))');
    expect(grid.className).toContain('items-stretch');
    expect(grid.className).toContain('[&>*]:h-full');
  });

  it('OrangeDialog and OrangeSheet expose padding compact/none and bodyClassName', () => {
    const { container, rerender } = render(
      withTheme(
        <OrangeDialog open onOpenChange={vi.fn()} title="测试" padding="compact" bodyClassName="custom-body">
          <span>内容</span>
        </OrangeDialog>,
      ),
    );
    const body = container.querySelector('[data-orange-overlay-padding="compact"]') as HTMLElement;
    expect(body).not.toBeNull();
    expect(body.className).toContain('custom-body');
    expect(body.className).toContain('px-3.5');

    rerender(
      withTheme(
        <OrangeSheet open onOpenChange={vi.fn()} title="抽屉" padding="none" bodyClassName="sheet-none">
          <span>内容</span>
        </OrangeSheet>,
      ),
    );
    const sheetBody = container.querySelector('[data-orange-overlay-padding="none"]') as HTMLElement;
    expect(sheetBody).not.toBeNull();
    expect(sheetBody.className).toContain('mt-0');
    expect(sheetBody.className).toContain('sheet-none');
  });
});
