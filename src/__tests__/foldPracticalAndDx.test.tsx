// @vitest-environment happy-dom
import { useEffect } from 'react';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  OrangeActionSheet,
  OrangeAdaptiveScaffold,
  OrangeCalendar,
  OrangeCommandPalette,
  OrangeDataTable,
  OrangeDialog,
  OrangeField,
  OrangeFoldSimulationProvider,
  OrangeFoldStageLayout,
  OrangeImageViewer,
  OrangeMediaGrid,
  OrangeSegmentedTabs,
  OrangeSheet,
  OrangeTextField,
  OrangeThemeProvider,
  OrangeTwoPaneLayout,
  classifyOrangeWindow,
  deriveFoldStateFromSegments,
  resolveFoldOverlayLayout,
  useOrangeHotkeys,
  useOrangeMasterDetail,
} from '../index';

function patchDialogApi() {
  if (typeof HTMLDialogElement === 'undefined') return;
  if (!HTMLDialogElement.prototype.showModal) {
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
      configurable: true,
      value(this: HTMLDialogElement) {
        this.setAttribute('open', '');
      },
    });
  }
  if (!HTMLDialogElement.prototype.close) {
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

describe('practical foldable UX & DX upgrades', () => {
  it('distinguishes flat square fold inner screens from phone landscape and physical hinge postures', () => {
    const foldFlat = classifyOrangeWindow(841, 900, { posture: 'flat' });
    expect(foldFlat.hasSeparatingHinge).toBe(false);
    expect(foldFlat.isSquareFoldInner).toBe(true);
    expect(foldFlat.recommendedLayout).toBe('split');

    const foldMid = classifyOrangeWindow(700, 860, { posture: 'flat' });
    expect(foldMid.recommendedLayout).toBe('wide-single');

    const phoneLandscape = classifyOrangeWindow(844, 390, { posture: 'flat' });
    expect(phoneLandscape.isSquareFoldInner).toBe(false);

    // Portrait orientation hint fixes Fold 6 841×900 book posture detection
    const portraitBook = deriveFoldStateFromSegments([], 'folded', 841, 900, 'portrait');
    expect(portraitBook.posture).toBe('book');
    expect(portraitBook.hinge.orientation).toBe('vertical');

    const landscapeTabletop = deriveFoldStateFromSegments([], 'folded', 900, 841, 'landscape');
    expect(landscapeTabletop.posture).toBe('tabletop');
    expect(landscapeTabletop.hinge.orientation).toBe('horizontal');
  });

  it('resolveFoldOverlayLayout keeps flat unconstrained, respects book anchor/railSide, and docks tabletop to bottom half', () => {
    const flatWin = classifyOrangeWindow(841, 900, { posture: 'flat' });
    expect(resolveFoldOverlayLayout(flatWin).constrained).toBe(false);

    const bookWin = classifyOrangeWindow(841, 900, {
      posture: 'book',
      hinge: { isSeparating: true, orientation: 'vertical', width: 24, height: 0, primaryRatio: 0.5 },
      segments: [
        { left: 0, top: 0, width: 408, height: 900 },
        { left: 432, top: 0, width: 409, height: 900 },
      ],
    });
    const bookRight = resolveFoldOverlayLayout(bookWin, { railSide: 'end' });
    expect(bookRight.constrained).toBe(true);
    expect(bookRight.targetSegment).toBe('end');
    expect(bookRight.insetLeft).toBe(432);
    expect(bookRight.availWidth).toBe(409);

    const bookLeftAnchor = resolveFoldOverlayLayout(bookWin, { anchorPoint: { x: 100, y: 200 } });
    expect(bookLeftAnchor.targetSegment).toBe('start');
    expect(bookLeftAnchor.insetLeft).toBe(0);
    expect(bookLeftAnchor.availWidth).toBe(408);

    const tabletopWin = classifyOrangeWindow(900, 841, {
      posture: 'tabletop',
      hinge: { isSeparating: true, orientation: 'horizontal', width: 0, height: 24, primaryRatio: 0.5 },
      segments: [
        { left: 0, top: 0, width: 900, height: 408 },
        { left: 0, top: 432, width: 900, height: 409 },
      ],
    });
    const tabletopOverlay = resolveFoldOverlayLayout(tabletopWin);
    expect(tabletopOverlay.constrained).toBe(true);
    expect(tabletopOverlay.targetSegment).toBe('end');
    expect(tabletopOverlay.insetTop).toBe(432);
    expect(tabletopOverlay.availHeight).toBe(409);
  });

  it('injects fold-safe overlay insets into Dialog, Sheet(side=auto), ActionSheet, and CommandPalette', () => {
    patchDialogApi();
    const { container } = render(
      <OrangeThemeProvider mode="light" defaultRailSide="end" applyToRoot={false}>
        <OrangeFoldSimulationProvider simulation={{ width: 841, height: 900, posture: 'book', hingeSize: 24 }}>
          <OrangeDialog open onOpenChange={() => {}} title="书本弹窗">正文</OrangeDialog>
          <OrangeSheet open onOpenChange={() => {}} side="auto" title="自适应抽屉">内容</OrangeSheet>
          <OrangeActionSheet open onOpenChange={() => {}} actions={[{ id: '1', label: '项', onSelect: () => {} }]} />
          <OrangeCommandPalette open onOpenChange={() => {}} items={[{ id: 'c', label: '命令', onSelect: () => {} }]} />
        </OrangeFoldSimulationProvider>
      </OrangeThemeProvider>,
    );
    const dialogs = Array.from(container.querySelectorAll('dialog'));
    expect(dialogs.length).toBe(4);
    for (const dlg of dialogs) {
      expect(dlg.style.getPropertyValue('--orange-overlay-inset-left')).toBe('432px');
      expect(dlg.style.getPropertyValue('--orange-overlay-avail-w')).toBe('408px');
    }
    const sheet = container.querySelector('dialog.orange-sheet');
    expect(sheet?.getAttribute('data-side')).toBe('right');
  });

  it('OrangeTwoPaneLayout enforces minWidth guard, hinge-only flat mode, collapsiblePrimary, and master-detail continuity', () => {
    let mdRef: ReturnType<typeof useOrangeMasterDetail<string>> | null = null;
    function Harness() {
      const md = useOrangeMasterDetail<string>({ initialSelectedId: 'a' });
      mdRef = md;
      return (
        <OrangeTwoPaneLayout
          splitBehavior="auto"
          minPrimaryWidth={260}
          minDetailWidth={380}
          collapsiblePrimary
          activePane={md.activePane}
          onActivePaneChange={md.setActivePane}
          primary={<div>列表-{md.selectedId}</div>}
          detail={<div>详情-{md.selectedId}</div>}
        />
      );
    }

    // 600px flat is below 260 + 380 + 14 = 654px -> degrades cleanly to single pane (never crushes both)
    const narrow = render(
      <OrangeFoldSimulationProvider simulation={{ width: 600, height: 860, posture: 'flat' }}>
        <Harness />
      </OrangeFoldSimulationProvider>,
    );
    expect(narrow.getByText('详情-a').closest('[data-orange-pane="detail"]')?.className).toContain('hidden');
    fireEvent.click(narrow.getByText('列表-a'));
    // Unfold to 841px and select item 'b', then fold back to phone 390px -> stays on detail!
    narrow.rerender(
      <OrangeFoldSimulationProvider simulation={{ width: 841, height: 900, posture: 'flat' }}>
        <Harness />
      </OrangeFoldSimulationProvider>,
    );
    expect(narrow.getByText('详情-a').closest('[data-orange-pane="detail"]')?.className).not.toContain('hidden');
    act(() => {
      mdRef?.select('b');
    });
    narrow.rerender(
      <OrangeFoldSimulationProvider simulation={{ width: 390, height: 844, posture: 'flat' }}>
        <Harness />
      </OrangeFoldSimulationProvider>,
    );
    expect(narrow.getByText('详情-b').closest('[data-orange-pane="detail"]')?.className).not.toContain('hidden');
  });

  it('OrangeFoldStageLayout preserves child mounts across flat/tabletop/desktop transitions', () => {
    let stageMounts = 0;
    function StageProbe() {
      useEffect(() => {
        stageMounts += 1;
      }, []);
      return <div>画布内容</div>;
    }

    const { rerender, getByText } = render(
      <OrangeFoldSimulationProvider simulation={{ width: 841, height: 900, posture: 'flat' }}>
        <OrangeFoldStageLayout stage={<StageProbe />} controls={<div>操控区</div>} showHingeGuide />
      </OrangeFoldSimulationProvider>,
    );
    expect(stageMounts).toBe(1);
    expect(getByText('画布内容')).toBeTruthy();

    rerender(
      <OrangeFoldSimulationProvider simulation={{ width: 900, height: 841, posture: 'tabletop', hingeSize: 24 }}>
        <OrangeFoldStageLayout stage={<StageProbe />} controls={<div>操控区</div>} showHingeGuide />
      </OrangeFoldSimulationProvider>,
    );
    rerender(
      <OrangeFoldSimulationProvider simulation={{ width: 1200, height: 800, posture: 'flat' }}>
        <OrangeFoldStageLayout stage={<StageProbe />} controls={<div>操控区</div>} showHingeGuide />
      </OrangeFoldSimulationProvider>,
    );
    expect(stageMounts).toBe(1);
  });

  it('OrangeAdaptiveScaffold overlays Fold6 duo rail, collapses extra compact tabs, and updates toast offset', () => {
    const items = Array.from({ length: 7 }, (_, i) => ({
      id: `t${i}`,
      label: `项${i}`,
      icon: <span>{i}</span>,
    }));

    const fold = render(
      <OrangeFoldSimulationProvider simulation={{ width: 841, height: 900, posture: 'flat' }}>
        <OrangeAdaptiveScaffold items={items} selectedId="t0" onSelect={() => {}}>
          <div>正文</div>
        </OrangeAdaptiveScaffold>
      </OrangeFoldSimulationProvider>,
    );
    const main = fold.container.querySelector('main')!;
    // Overlay mode leaves full width without 88px right padding shift
    expect(main.style.paddingRight).toBe('');
    expect(document.documentElement.style.getPropertyValue('--orange-toast-bottom-offset')).toBe('16px');
    fold.unmount();

    const phone = render(
      <OrangeFoldSimulationProvider simulation={{ width: 390, height: 844, posture: 'flat' }}>
        <OrangeAdaptiveScaffold items={items} selectedId="t0" onSelect={() => {}} maxCompactItems={5}>
          <div>手机正文</div>
        </OrangeAdaptiveScaffold>
      </OrangeFoldSimulationProvider>,
    );
    expect(phone.getByRole('button', { name: /更多/ })).toBeTruthy();
    expect(document.documentElement.style.getPropertyValue('--orange-toast-bottom-offset')).toBe('84px');
  });

  it('OrangeDataTable supports priority hiding, manual sort, and row selection with select-all', () => {
    const onSortChange = vi.fn();
    const onSelectedRowKeysChange = vi.fn();
    const rows = [
      { id: '1', name: 'node-a', region: '华东', ms: 12 },
      { id: '2', name: 'node-b', region: '华西', ms: 24 },
    ];
    const { queryByText, getByRole, getAllByRole } = render(
      <OrangeFoldSimulationProvider simulation={{ width: 700, height: 860, posture: 'flat' }}>
        <OrangeDataTable
          data={rows}
          rowKey={(r) => r.id}
          stickyFirstColumn
          manualSort
          sort={{ key: 'name', dir: 'asc' }}
          onSortChange={onSortChange}
          selectable
          selectedRowKeys={['1']}
          onSelectedRowKeysChange={onSelectedRowKeysChange}
          columns={[
            { key: 'name', header: '节点', priority: 1, sortable: true },
            { key: 'region', header: '区域', priority: 3 },
            { key: 'ms', header: '延迟', priority: 2 },
          ]}
        />
      </OrangeFoldSimulationProvider>,
    );
    // Priority 3 column is hidden at 700px
    expect(queryByText('区域')).toBeNull();
    fireEvent.click(getByRole('button', { name: '节点' }));
    expect(onSortChange).toHaveBeenCalledWith({ key: 'name', dir: 'desc' });

    const checkboxes = getAllByRole('checkbox');
    fireEvent.click(checkboxes[0]); // header select-all selects both rows
    expect(onSelectedRowKeysChange).toHaveBeenCalledWith(['1', '2']);
  });

  it('OrangeField links aria metadata and uncontrolled controls submit via native FormData', async () => {
    const user = userEvent.setup();
    let submitted: Record<string, FormDataEntryValue> = {};
    const { getByLabelText, getByRole } = render(
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitted = Object.fromEntries(new FormData(e.currentTarget).entries());
        }}
      >
        <OrangeField label="服务名" required error="请输入合法名称">
          <OrangeTextField name="svc" defaultValue="alpha" />
        </OrangeField>
        <OrangeSegmentedTabs
          name="tier"
          defaultValue="pro"
          options={[
            { value: 'free', label: '免费' },
            { value: 'pro', label: '专业' },
          ]}
        />
        <button type="submit">提交</button>
      </form>,
    );
    const input = getByLabelText(/服务名/) as HTMLInputElement;
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBeTruthy();

    await user.clear(input);
    await user.type(input, 'beta');
    await user.click(getByRole('button', { name: '提交' }));
    expect(submitted.svc).toBe('beta');
    expect(submitted.tier).toBe('pro');
  });

  it('OrangeCalendar renders dual months on wide flat screen and single month on book half-screen', () => {
    const wide = render(
      <OrangeFoldSimulationProvider simulation={{ width: 841, height: 900, posture: 'flat' }}>
        <OrangeCalendar mode="range" months="auto" rangeValue={{ start: '2026-12-01', end: '2026-12-10' }} onRangeChange={() => {}} />
      </OrangeFoldSimulationProvider>,
    );
    expect(wide.getAllByRole('grid').length).toBe(2);
    wide.unmount();

    const book = render(
      <OrangeFoldSimulationProvider simulation={{ width: 841, height: 900, posture: 'book', hingeSize: 24 }}>
        <OrangeCalendar mode="range" months="auto" rangeValue={{ start: '2026-12-01', end: '2026-12-10' }} onRangeChange={() => {}} />
      </OrangeFoldSimulationProvider>,
    );
    expect(book.getAllByRole('grid').length).toBe(1);
  });

  it('OrangeImageViewer splits cleanly on tabletop, OrangeMediaGrid supports auto columns, and useOrangeHotkeys skips inputs/IME', () => {
    patchDialogApi();
    const viewer = render(
      <OrangeFoldSimulationProvider simulation={{ width: 900, height: 841, posture: 'tabletop', hingeSize: 24 }}>
        <OrangeImageViewer
          open
          onOpenChange={() => {}}
          items={[
            { id: '1', src: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=', alt: '图一' },
            { id: '2', src: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=', alt: '图二' },
          ]}
        />
      </OrangeFoldSimulationProvider>,
    );
    expect(viewer.getByTestId('orange-viewer-tabletop-stage')).toBeTruthy();
    expect(viewer.getByTestId('orange-viewer-tabletop-controls')).toBeTruthy();
    expect(viewer.getByText(/1 \/ 2/)).toBeTruthy();

    const grid = render(
      <OrangeMediaGrid
        columns="auto"
        minTileWidth={120}
        items={[{ id: 'm1', src: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=' }]}
      />,
    );
    expect(grid.container.firstElementChild?.getAttribute('style')).toContain('repeat(auto-fill, minmax(120px, 1fr))');

    const hotkeySpy = vi.fn();
    function HotkeyProbe() {
      useOrangeHotkeys([{ combo: 'Mod+K', handler: hotkeySpy }]);
      return <input aria-label="输入测试" />;
    }
    const hk = render(<HotkeyProbe />);
    const input = hk.getByLabelText('输入测试');
    // Ignored when focused inside input
    fireEvent.keyDown(input, { key: 'k', ctrlKey: true });
    expect(hotkeySpy).not.toHaveBeenCalled();
    // Ignored during IME composition
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true, keyCode: 229 });
    expect(hotkeySpy).not.toHaveBeenCalled();
    // Triggered outside inputs
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    fireEvent.keyDown(window, { key: 'k', metaKey: true });
    expect(hotkeySpy).toHaveBeenCalledTimes(1);
  });
});
