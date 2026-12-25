// @vitest-environment happy-dom
import { useEffect, useRef } from 'react';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  OrangeActionSheet,
  OrangeAdaptiveColumns,
  OrangeAdaptiveScaffold,
  OrangeCalendar,
  OrangeCenteredContent,
  OrangeCheckbox,
  OrangeColorPicker,
  OrangeCommandPalette,
  OrangeDataTable,
  OrangeDatePicker,
  OrangeDialog,
  OrangeField,
  OrangeFoldSimulationProvider,
  OrangeFoldStageLayout,
  OrangeImageViewer,
  OrangeMediaGrid,
  OrangeSegmentedTabs,
  OrangeSheet,
  OrangeSupportingPaneLayout,
  OrangeTagInput,
  OrangeTextField,
  OrangeThemeProvider,
  OrangeThreePaneLayout,
  OrangeToastProvider,
  OrangeTwoPaneLayout,
  classifyOrangeWindow,
  deriveFoldStateFromSegments,
  resolveFoldOverlayLayout,
  useFoldCollisionPadding,
  useOrangeHotkeys,
  useOrangeMasterDetail,
  useOrangeRailMinimizeRequest,
  useOrangeToast,
  useOrangeTwoPaneContext,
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

  it('keeps {detail} mounted via portal across breakpoints in compactDetailMode="sheet" and persists resizable width per persistKey', () => {
    patchDialogApi();
    localStorage.clear();
    let detailMounts = 0;
    function DetailProbe() {
      const ctx = useOrangeTwoPaneContext();
      useEffect(() => {
        detailMounts += 1;
      }, []);
      return <div data-testid="detail-probe" data-single={String(ctx?.isSinglePane)}>详情保活</div>;
    }

    const { rerender, getByRole, getByTestId } = render(
      <OrangeFoldSimulationProvider simulation={{ width: 960, height: 800, posture: 'flat' }}>
        <OrangeTwoPaneLayout
          compactDetailMode="sheet"
          detailSheetTitle="自定义详情"
          resizable
          persistKey="tp-a"
          defaultPrimaryWidth={300}
          primary={<div>主栏</div>}
          detail={<DetailProbe />}
        />
      </OrangeFoldSimulationProvider>,
    );
    expect(detailMounts).toBe(1);
    expect(getByTestId('detail-probe').getAttribute('data-single')).toBe('false');

    const sep = getByRole('separator');
    const before = Number(sep.getAttribute('aria-valuenow'));
    fireEvent.keyDown(sep, { key: 'ArrowRight' });
    const after = Number(sep.getAttribute('aria-valuenow'));
    expect(after).toBeGreaterThan(before);
    expect(localStorage.getItem('orange-ui:two-pane:tp-a')).toBe(String(after));

    // Switch to uncached persistKey -> resets back to defaultPrimaryWidth
    rerender(
      <OrangeFoldSimulationProvider simulation={{ width: 960, height: 800, posture: 'flat' }}>
        <OrangeTwoPaneLayout
          compactDetailMode="sheet"
          detailSheetTitle="自定义详情"
          resizable
          persistKey="tp-b"
          defaultPrimaryWidth={300}
          primary={<div>主栏</div>}
          detail={<DetailProbe />}
        />
      </OrangeFoldSimulationProvider>,
    );
    expect(Number(getByRole('separator').getAttribute('aria-valuenow'))).toBe(300);

    // Fold to phone 390px -> detail portal moves into sheet without unmounting
    rerender(
      <OrangeFoldSimulationProvider simulation={{ width: 390, height: 844, posture: 'flat' }}>
        <OrangeTwoPaneLayout
          compactDetailMode="sheet"
          detailSheetTitle="自定义详情"
          activePane="detail"
          resizable
          persistKey="tp-b"
          defaultPrimaryWidth={300}
          primary={<div>主栏</div>}
          detail={<DetailProbe />}
        />
      </OrangeFoldSimulationProvider>,
    );
    expect(detailMounts).toBe(1);
    expect(getByTestId('detail-probe').getAttribute('data-single')).toBe('true');
  });

  it('aligns OrangeAdaptiveColumns and OrangeCenteredContent to book hinge and keeps OrangeThreePaneLayout inspector mounted', () => {
    patchDialogApi();
    const cols = render(
      <OrangeFoldSimulationProvider simulation={{ width: 841, height: 900, posture: 'book', hingeSize: 24 }}>
        <OrangeAdaptiveColumns alignToHinge compactColumns={1} foldColumns={2} desktopColumns={3}>
          <div>A</div>
          <div>B</div>
        </OrangeAdaptiveColumns>
        <OrangeCenteredContent maxWidth={500} avoidHingeOnBook="end">
          <div>设置正文</div>
        </OrangeCenteredContent>
      </OrangeFoldSimulationProvider>,
    );
    const gridEl = cols.getByText('A').parentElement!;
    expect(gridEl.style.columnGap).toBe('24px');
    const centeredWrapper = cols.getByText('设置正文').parentElement!.parentElement!;
    expect(centeredWrapper.style.paddingLeft).toBe('432px');
    cols.unmount();

    let inspectorMounts = 0;
    function InspectorProbe() {
      useEffect(() => {
        inspectorMounts += 1;
      }, []);
      return <div data-testid="inspector-probe">检查器</div>;
    }

    const tp = render(
      <OrangeFoldSimulationProvider simulation={{ width: 1500, height: 860, posture: 'flat' }}>
        <OrangeThreePaneLayout
          inspectorOpen
          minThreePaneWidth={1160}
          collapsiblePrimary
          detailSheetTitle="详情抽屉"
          primary={<div>主栏</div>}
          detail={<div>正文</div>}
          inspector={<InspectorProbe />}
        />
      </OrangeFoldSimulationProvider>,
    );
    expect(inspectorMounts).toBe(1);
    tp.rerender(
      <OrangeFoldSimulationProvider simulation={{ width: 960, height: 860, posture: 'flat' }}>
        <OrangeThreePaneLayout
          inspectorOpen
          minThreePaneWidth={1160}
          collapsiblePrimary
          detailSheetTitle="详情抽屉"
          primary={<div>主栏</div>}
          detail={<div>正文</div>}
          inspector={<InspectorProbe />}
        />
      </OrangeFoldSimulationProvider>,
    );
    expect(inspectorMounts).toBe(1);
  });

  it('guards OrangeDataTable manualPagination loading, aligns stickyFirstColumn left-12, and hides non-priority cols in compact scroll mode', () => {
    const onPageChange = vi.fn();
    const rows = [{ id: '1', name: 'node-a', region: '华东', ms: 12 }];
    const loadingView = render(
      <OrangeFoldSimulationProvider simulation={{ width: 390, height: 844, posture: 'flat' }}>
        <OrangeDataTable
          data={rows}
          rowKey={(r) => r.id}
          loading
          pagination
          manualPagination
          page={3}
          totalItems={0}
          onPageChange={onPageChange}
          mobileMode="scroll"
          stickyFirstColumn
          selectable
          columns={[
            { key: 'name', header: '节点', priority: 1 },
            { key: 'region', header: '区域', priority: 2 },
            { key: 'ms', header: '延迟', priority: 1 },
          ]}
        />
      </OrangeFoldSimulationProvider>,
    );
    expect(onPageChange).not.toHaveBeenCalled();
    loadingView.unmount();

    const loadedView = render(
      <OrangeFoldSimulationProvider simulation={{ width: 390, height: 844, posture: 'flat' }}>
        <OrangeDataTable
          data={rows}
          rowKey={(r) => r.id}
          pagination
          manualPagination
          page={1}
          totalItems={1}
          mobileMode="scroll"
          stickyFirstColumn
          selectable
          columns={[
            { key: 'name', header: '节点', priority: 1 },
            { key: 'region', header: '区域', priority: 2 },
            { key: 'ms', header: '延迟', priority: 1 },
          ]}
        />
      </OrangeFoldSimulationProvider>,
    );
    expect(loadedView.queryByText('区域')).toBeNull();
    const headerCells = Array.from(loadedView.container.querySelectorAll('thead th'));
    expect(headerCells[0]?.className).toContain('w-12');
    expect(headerCells[1]?.className).toContain('left-12');
  });

  it('projects useFoldCollisionPadding through viewportRef and places book auto Toast at top-center', () => {
    let paddingResult: unknown = null;
    function Inner() {
      const triggerRef = useRef<HTMLButtonElement | null>(null);
      paddingResult = useFoldCollisionPadding(triggerRef, true, 'auto', 12, { x: 260, y: 200 });
      return <button ref={triggerRef} type="button">触发</button>;
    }
    function Probe() {
      const frameRef = useRef<HTMLDivElement | null>(null);
      return (
        <OrangeFoldSimulationProvider
          simulation={{ width: 841, height: 900, posture: 'book', hingeSize: 24 }}
          viewportRef={frameRef}
        >
          <div ref={frameRef}>
            <Inner />
          </div>
        </OrangeFoldSimulationProvider>
      );
    }
    const prevInnerW = window.innerWidth;
    const prevInnerH = window.innerHeight;
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1200 });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 900 });
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
      left: 180,
      top: 0,
      right: 1021,
      bottom: 900,
      width: 841,
      height: 900,
      x: 180,
      y: 0,
      toJSON: () => ({}),
    });

    const p = render(<Probe />);
    // Click at x=260 inside frame [180..1021] lands in left segment [180..588] -> right padding avoids crease
    expect(paddingResult).toEqual({
      top: 12,
      right: 1200 - 588 + 12,
      bottom: 12,
      left: 180 + 12,
    });
    p.unmount();

    Object.defineProperty(window, 'innerWidth', { configurable: true, value: prevInnerW });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: prevInnerH });

    function ToastTrigger() {
      const { showToast } = useOrangeToast();
      useEffect(() => {
        showToast('书本通知');
      }, [showToast]);
      return null;
    }
    const tv = render(
      <OrangeFoldSimulationProvider simulation={{ width: 841, height: 900, posture: 'book', hingeSize: 24 }}>
        <OrangeToastProvider placement="auto">
          <ToastTrigger />
        </OrangeToastProvider>
      </OrangeFoldSimulationProvider>,
    );
    const layer = tv.getByRole('region', { name: '通知提示' });
    expect(layer.getAttribute('data-placement')).toBe('top-center');
  });

  it('fixes TagInput required with existing tags, resets uncontrolled controls on form.reset(), and hardens DatePicker/Calendar/ActionSheet/CommandPalette', () => {
    patchDialogApi();
    const { container, getByLabelText, getByRole } = render(
      <form data-testid="reset-form">
        <OrangeField label="标签组" required>
          <OrangeTagInput name="tags" defaultTags={['alpha']} />
        </OrangeField>
        <OrangeField label="服务名">
          <OrangeTextField name="svc" defaultValue="init-svc" />
        </OrangeField>
        <OrangeCheckbox name="tri" defaultChecked="indeterminate" label="半选项" />
        <OrangeSegmentedTabs
          name="mode"
          defaultValue="b"
          options={[
            { value: 'a', label: 'A', disabled: true },
            { value: 'b', label: 'B' },
            { value: 'c', label: 'C' },
          ]}
        />
        <OrangeDatePicker name="dt" defaultValue="2026-12-10" />
        <OrangeColorPicker name="color" defaultValue="#0F77FF" />
      </form>,
    );
    const tagInput = getByLabelText(/标签组/) as HTMLInputElement;
    expect(tagInput.required).toBe(false);

    const svcInput = getByLabelText('服务名') as HTMLInputElement;
    fireEvent.change(svcInput, { target: { value: 'changed' } });
    expect(svcInput.value).toBe('changed');

    const checkbox = getByRole('checkbox', { name: '半选项' });
    fireEvent.click(checkbox);
    expect(checkbox.getAttribute('data-state')).not.toBe('indeterminate');

    const segC = getByRole('tab', { name: 'C' });
    fireEvent.click(segC);
    expect(segC.getAttribute('aria-selected')).toBe('true');

    const hexInput = container.querySelector('input[aria-label="HEX 色值"]') as HTMLInputElement;
    fireEvent.change(hexInput, { target: { value: '#123456' } });

    const form = container.querySelector('form')!;
    act(() => {
      form.reset();
    });
    expect(svcInput.value).toBe('init-svc');
    expect(checkbox.getAttribute('data-state')).toBe('indeterminate');
    expect(getByRole('tab', { name: 'B' }).getAttribute('aria-selected')).toBe('true');
    expect(hexInput.value.toUpperCase()).toBe('#0F77FF');

    // Dual-month Calendar emits single tabIndex=0 and skips highlighting outside-month gray cells
    const cal = render(
      <OrangeCalendar
        mode="single"
        months={2}
        value="2026-12-01"
        onChange={() => {}}
      />,
    );
    expect(cal.getAllByRole('grid').length).toBe(2);
    const tabbable = Array.from(cal.container.querySelectorAll('[role="gridcell"][tabindex="0"], [role="gridcell"] button[tabindex="0"]'));
    expect(tabbable.length).toBe(1);
    const selectedCells = cal.container.querySelectorAll('[aria-selected="true"]');
    expect(selectedCells.length).toBe(1);
    cal.unmount();

    // DatePicker tabletop merges custom onClick and respects field invalid border
    const customClick = vi.fn();
    const dp = render(
      <OrangeFoldSimulationProvider simulation={{ width: 900, height: 841, posture: 'tabletop', hingeSize: 24 }}>
        <OrangeField label="日期" error="必选">
          <OrangeDatePicker onClick={customClick} />
        </OrangeField>
      </OrangeFoldSimulationProvider>,
    );
    const dpBtn = dp.getByLabelText('日期');
    expect(dpBtn.className).toContain('--orange-destructive');
    fireEvent.click(dpBtn);
    expect(customClick).toHaveBeenCalledTimes(1);
    dp.unmount();

    // CommandPalette uses CSS var --orange-dialog-max-w & tightens marginTop on tabletop; ActionSheet has flex-1 list
    const overlay = render(
      <OrangeFoldSimulationProvider simulation={{ width: 900, height: 841, posture: 'tabletop', hingeSize: 24 }}>
        <OrangeCommandPalette open onOpenChange={() => {}} items={[{ id: '1', label: '测试命令', onSelect: () => {} }]} />
        <OrangeActionSheet open onOpenChange={() => {}} actions={[{ id: 'a', label: '选项', onSelect: () => {} }]} />
      </OrangeFoldSimulationProvider>,
    );
    const paletteDlg = overlay.container.querySelector('dialog.orange-command-palette') as HTMLElement;
    expect(paletteDlg.className).not.toContain('max-w-[520px]');
    expect(paletteDlg.style.getPropertyValue('--orange-dialog-max-w')).toBe('520px');
    expect(paletteDlg.style.marginTop).toBe('16px');
    const actionSheetDlg = overlay.container.querySelector('dialog.orange-action-sheet') as HTMLElement;
    const actionList = actionSheetDlg.querySelector('.overflow-y-auto') as HTMLElement | null;
    expect(actionList).not.toBeNull();
    expect(actionList?.className).toContain('min-h-0');
    expect(actionList?.className).toContain('flex-1');
  });

  it('auto-minimizes Fold6 Duo rail when docked supporting pane requests it, supports manual expand and ref-counting', () => {
    const items = [
      { id: 'home', label: '首页', icon: <span>H</span> },
      { id: 'settings', label: '设置', icon: <span>S</span> },
    ];
    function RefProbe({ active }: { active: boolean }) {
      useOrangeRailMinimizeRequest(active);
      return null;
    }

    const view = render(
      <OrangeFoldSimulationProvider simulation={{ width: 841, height: 900, posture: 'flat' }}>
        <OrangeAdaptiveScaffold items={items} selectedId="home" onSelect={() => {}}>
          <OrangeSupportingPaneLayout
            open
            onOpenChange={() => {}}
            supportingTitle="属性"
            supporting={<div>辅助面板</div>}
            main={<div>主画布</div>}
          />
          <RefProbe active />
        </OrangeAdaptiveScaffold>
      </OrangeFoldSimulationProvider>,
    );
    // Both SupportingPaneLayout (side-by-side: 841 >= 420+320+1) and RefProbe hold minimize requests -> collapsed to circular button
    expect(view.getByRole('button', { name: /展开/ })).toBeTruthy();

    // User manually expands the floating rail over the pane
    fireEvent.click(view.getByRole('button', { name: /展开/ }));
    expect(view.getByRole('button', { name: /收起/ })).toBeTruthy();

    // Removing only one of the two requests keeps minimize request active (ref-count = 1)
    view.rerender(
      <OrangeFoldSimulationProvider simulation={{ width: 841, height: 900, posture: 'flat' }}>
        <OrangeAdaptiveScaffold items={items} selectedId="home" onSelect={() => {}}>
          <OrangeSupportingPaneLayout
            open={false}
            onOpenChange={() => {}}
            supportingTitle="属性"
            supporting={<div>辅助面板</div>}
            main={<div>主画布</div>}
          />
          <RefProbe active />
        </OrangeAdaptiveScaffold>
      </OrangeFoldSimulationProvider>,
    );
    // Closing both releases all requests cleanly and stays expanded
    view.rerender(
      <OrangeFoldSimulationProvider simulation={{ width: 841, height: 900, posture: 'flat' }}>
        <OrangeAdaptiveScaffold items={items} selectedId="home" onSelect={() => {}}>
          <OrangeSupportingPaneLayout
            open={false}
            onOpenChange={() => {}}
            supportingTitle="属性"
            supporting={<div>辅助面板</div>}
            main={<div>主画布</div>}
          />
          <RefProbe active={false} />
        </OrangeAdaptiveScaffold>
      </OrangeFoldSimulationProvider>,
    );
    expect(view.getByRole('button', { name: /收起/ })).toBeTruthy();

    // Re-opening supporting pane auto-minimizes again (userExpandedOverPane reset when count dropped to 0)
    view.rerender(
      <OrangeFoldSimulationProvider simulation={{ width: 841, height: 900, posture: 'flat' }}>
        <OrangeAdaptiveScaffold items={items} selectedId="home" onSelect={() => {}}>
          <OrangeSupportingPaneLayout
            open
            onOpenChange={() => {}}
            supportingTitle="属性"
            supporting={<div>辅助面板</div>}
            main={<div>主画布</div>}
          />
          <RefProbe active={false} />
        </OrangeAdaptiveScaffold>
      </OrangeFoldSimulationProvider>,
    );
    expect(view.getByRole('button', { name: /展开/ })).toBeTruthy();
  });
});
