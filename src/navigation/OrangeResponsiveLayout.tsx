import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { createPortal } from 'react-dom';
import { cn } from '../components/cn.js';
import { OrangeSheet } from '../components/OrangeDialog.js';
import {
  OrangePortalProvider,
  useOrangePortalContainer,
} from '../components/OrangePortalContext.js';
import { resolveFoldOverlayLayout } from '../components/useFoldSafeOverlay.js';
import { useOrangeLocale } from '../theme/OrangeLocaleContext.js';
import {
  useOrangeFoldSimulation,
  useOrangeWindow,
  type OrangeFormFactor,
} from '../theme/useOrangeWindow.js';
import { useOrangeRailMinimizeRequest } from './OrangeAdaptiveScaffold.js';
import {
  OrangeTwoPaneLayout,
  projectHingeToContainer,
  type OrangeContainerBox,
  type OrangeTwoPaneActivePane,
  type OrangeTwoPaneCompactDetailMode,
  type OrangeTwoPaneSplitBehavior,
} from './OrangeTwoPaneLayout.js';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

const emptySubscribe = () => () => {};
function useIsClient(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}

function createStablePortalHost(): HTMLDivElement | null {
  if (typeof document === 'undefined') return null;
  const el = document.createElement('div');
  el.style.display = 'contents';
  return el;
}

function movePortalHostPreservingScroll(host: HTMLDivElement, target: HTMLElement): void {
  if (host.parentNode === target) return;
  const scrollSnapshots: Array<{ el: HTMLElement; top: number; left: number }> = [];
  if (host.isConnected) {
    const descendants = host.querySelectorAll<HTMLElement>('*');
    for (let i = 0; i < descendants.length; i++) {
      const node = descendants[i];
      if (node.scrollTop !== 0 || node.scrollLeft !== 0) {
        scrollSnapshots.push({ el: node, top: node.scrollTop, left: node.scrollLeft });
      }
    }
  }
  target.appendChild(host);
  for (let i = 0; i < scrollSnapshots.length; i++) {
    const snap = scrollSnapshots[i];
    snap.el.scrollTop = snap.top;
    snap.el.scrollLeft = snap.left;
  }
}

export function resolveAdaptiveColumnCount(
  formFactor: OrangeFormFactor,
  compactColumns = 1,
  foldColumns = 2,
  desktopColumns = 3,
  ultrawideColumns = 4,
): number {
  switch (formFactor) {
    case 'phone':
      return Math.max(1, compactColumns);
    case 'fold-inner':
      return Math.max(1, foldColumns);
    case 'desktop':
      return Math.max(1, desktopColumns);
    case 'ultrawide':
      return Math.max(1, ultrawideColumns);
  }
}

export function distributeMasonryColumns<T>(
  items: T[],
  columnCount: number,
  getItemWeight?: (index: number) => number,
): T[][] {
  const cols = Math.max(1, Math.floor(columnCount));
  if (cols <= 1) return [items.slice()];
  const buckets: T[][] = Array.from({ length: cols }, () => []);
  if (!getItemWeight) {
    items.forEach((item, idx) => {
      buckets[idx % cols].push(item);
    });
    return buckets;
  }
  const heights = new Array<number>(cols).fill(0);
  items.forEach((item, idx) => {
    let targetCol = 0;
    let minHeight = heights[0];
    for (let c = 1; c < cols; c++) {
      if (heights[c] < minHeight) {
        minHeight = heights[c];
        targetCol = c;
      }
    }
    const raw = getItemWeight(idx);
    const weight = Number.isFinite(raw) && raw > 0 ? raw : 1;
    buckets[targetCol].push(item);
    heights[targetCol] += weight;
  });
  return buckets;
}

export interface OrangeAdaptiveColumnsProps {
  children: React.ReactNode;
  compactColumns?: number;
  foldColumns?: number;
  desktopColumns?: number;
  ultrawideColumns?: number;
  minItemWidth?: number;
  alignToHinge?: boolean;
  masonry?: boolean;
  getItemWeight?: (index: number) => number;
  /** 非瀑布流模式下开启同行等高拉伸（`items-stretch [&>*]:h-full`）。 */
  equalHeight?: boolean;
  /** 分列断点基准：`container` 走容器宽 `@container`，`window` 走窗口形态 `win.formFactor`（防折叠屏中缝错位）。 */
  breakpointMode?: 'container' | 'window';
  gap?: number;
  useContainerWidth?: boolean;
  simulatedWidth?: number;
  className?: string;
}

/**
 * 全端自适应列数网格：
 * - 默认无 `simulatedWidth` 时优先走 CSS `@container`（`.orange-container-inline`）及 `minItemWidth` 流式算列
 * - `alignToHinge` 在 `book` 半折态强制 2 列对齐物理竖铰链，列间距等于真实铰链宽，卡片绝不压折痕
 * - `masonry` 启用多列瀑布流排布，消除不同高度卡片同行时的大面积底部空白
 */
export function OrangeAdaptiveColumns({
  children,
  compactColumns = 1,
  foldColumns = 2,
  desktopColumns = 3,
  ultrawideColumns = 4,
  minItemWidth,
  alignToHinge = false,
  masonry = false,
  getItemWeight,
  equalHeight = false,
  breakpointMode = 'container',
  gap = 12,
  useContainerWidth = false,
  simulatedWidth,
  className,
}: OrangeAdaptiveColumnsProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const contextSim = useOrangeFoldSimulation();
  const isSimulatedMode = simulatedWidth !== undefined || contextSim !== null;
  const win = useOrangeWindow(
    simulatedWidth,
    useContainerWidth || (alignToHinge && breakpointMode !== 'window') ? containerRef : undefined,
  );
  const [containerBox, setContainerBox] = useState<OrangeContainerBox | null>(null);

  const isBookHinge =
    alignToHinge && win.posture === 'book' && win.hinge.isSeparating;
  const shouldMeasureBox = isBookHinge && !win.isSimulated && win.segments.length >= 2;

  useEffect(() => {
    if (!shouldMeasureBox) return;
    const el = containerRef.current;
    if (!el) return;

    const measure = () => {
      const r = el.getBoundingClientRect();
      const next: OrangeContainerBox = {
        left: Math.round(r.left),
        top: Math.round(r.top),
        width: Math.round(r.width),
        height: Math.round(r.height),
      };
      setContainerBox((prev) =>
        prev &&
        prev.left === next.left &&
        prev.top === next.top &&
        prev.width === next.width &&
        prev.height === next.height
          ? prev
          : next,
      );
    };

    measure();
    let ro: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(measure);
      ro.observe(el);
    }
    window.addEventListener('resize', measure, { passive: true });
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [shouldMeasureBox, win.width, win.height]);

  const effectiveBox: OrangeContainerBox | null = isBookHinge
    ? win.isSimulated
      ? { left: 0, top: 0, width: win.width, height: win.height }
      : containerBox
    : null;

  const projectedHinge =
    isBookHinge && win.segments.length >= 2
      ? projectHingeToContainer(win.segments, effectiveBox, 'vertical')
      : null;

  const useHingeGrid = isBookHinge && (projectedHinge === null || projectedHinge.intersects);
  const hasMinItemWidth = minItemWidth !== undefined && Number.isFinite(minItemWidth) && minItemWidth > 0;
  const useCssContainerQueries =
    !masonry && !useHingeGrid && !hasMinItemWidth && !isSimulatedMode && breakpointMode !== 'window';

  let gridStyle: React.CSSProperties;
  let masonryColCount = 1;
  if (useHingeGrid) {
    masonryColCount = 2;
    const hingeGap =
      projectedHinge && projectedHinge.intersects
        ? projectedHinge.gapPx
        : win.hinge.width > 0
          ? win.hinge.width
          : Math.max(gap, 16);
    if (projectedHinge && projectedHinge.intersects) {
      gridStyle = {
        gridTemplateColumns: `${projectedHinge.startPx}px minmax(0, 1fr)`,
        columnGap: `${hingeGap}px`,
        rowGap: `${gap}px`,
      };
    } else {
      const ratio = Math.min(Math.max(win.hinge.primaryRatio || 0.5, 0.3), 0.7);
      const leftFr = Math.round(ratio * 100);
      const rightFr = Math.max(1, 100 - leftFr);
      gridStyle = {
        gridTemplateColumns: `${leftFr}fr ${rightFr}fr`,
        columnGap: `${hingeGap}px`,
        rowGap: `${gap}px`,
      };
    }
  } else if (hasMinItemWidth) {
    const safeMin = Math.max(80, Math.round(minItemWidth));
    if (isSimulatedMode || masonry) {
      const simCols = Math.max(1, Math.floor((win.width + gap) / (safeMin + gap)));
      masonryColCount = simCols;
      gridStyle = {
        gridTemplateColumns: `repeat(${simCols}, minmax(0, 1fr))`,
        gap: `${gap}px`,
      };
    } else {
      gridStyle = {
        gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, ${safeMin}px), 1fr))`,
        gap: `${gap}px`,
      };
    }
  } else if (useCssContainerQueries) {
    gridStyle = {
      gap: `${gap}px`,
      '--orange-cols-compact': Math.max(1, compactColumns),
      '--orange-cols-fold': Math.max(1, foldColumns),
      '--orange-cols-desktop': Math.max(1, desktopColumns),
      '--orange-cols-ultrawide': Math.max(1, ultrawideColumns),
    } as React.CSSProperties;
  } else {
    const cols = resolveAdaptiveColumnCount(
      win.formFactor,
      compactColumns,
      foldColumns,
      desktopColumns,
      ultrawideColumns,
    );
    masonryColCount = cols;
    gridStyle = {
      gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
      gap: `${gap}px`,
    };
  }

  if (masonry) {
    const items = React.Children.toArray(children);
    const buckets = distributeMasonryColumns(items, masonryColCount, getItemWeight);
    return (
      <div ref={containerRef} className="orange-container-inline w-full min-w-0">
        <div
          style={gridStyle}
          className={cn('grid w-full min-w-0 items-start', className)}
        >
          {buckets.map((colItems, colIdx) => (
            <div
              key={colIdx}
              data-orange-masonry-col={colIdx}
              className="flex min-w-0 flex-col"
              style={{ gap: `${gap}px` }}
            >
              {colItems}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="orange-container-inline w-full min-w-0">
      <div
        style={gridStyle}
        data-orange-breakpoint-mode={breakpointMode}
        className={cn(
          'grid w-full min-w-0',
          equalHeight && 'items-stretch [&>*]:h-full',
          useCssContainerQueries &&
            'grid-cols-[repeat(var(--orange-cols-compact),minmax(0,1fr))] @[600px]:grid-cols-[repeat(var(--orange-cols-fold),minmax(0,1fr))] @[900px]:grid-cols-[repeat(var(--orange-cols-desktop),minmax(0,1fr))] @[1440px]:grid-cols-[repeat(var(--orange-cols-ultrawide),minmax(0,1fr))]',
          className,
        )}
      >
        {children}
      </div>
    </div>
  );
}

export interface OrangeCenteredContentProps {
  children: React.ReactNode;
  maxWidth?: number;
  avoidHingeOnBook?: 'none' | 'start' | 'end';
  className?: string;
}

/**
 * 大屏/折叠屏单栏内容居中限宽容器（平展居中；`avoidHingeOnBook` 开启后仅在 `book` 半折态落入单侧半屏）。
 */
export function OrangeCenteredContent({
  children,
  maxWidth = 640,
  avoidHingeOnBook = 'none',
  className,
}: OrangeCenteredContentProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const win = useOrangeWindow();
  const [containerBox, setContainerBox] = useState<OrangeContainerBox | null>(null);

  const shouldAvoid =
    avoidHingeOnBook !== 'none' && win.posture === 'book' && win.hinge.isSeparating;
  const shouldMeasureBox = shouldAvoid && !win.isSimulated && win.segments.length >= 2;

  useEffect(() => {
    if (!shouldMeasureBox) return;
    const el = containerRef.current;
    if (!el) return;

    const measure = () => {
      const r = el.getBoundingClientRect();
      const next: OrangeContainerBox = {
        left: Math.round(r.left),
        top: Math.round(r.top),
        width: Math.round(r.width),
        height: Math.round(r.height),
      };
      setContainerBox((prev) =>
        prev &&
        prev.left === next.left &&
        prev.top === next.top &&
        prev.width === next.width &&
        prev.height === next.height
          ? prev
          : next,
      );
    };

    measure();
    let ro: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(measure);
      ro.observe(el);
    }
    window.addEventListener('resize', measure, { passive: true });
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [shouldMeasureBox, win.width, win.height]);

  const effectiveBox: OrangeContainerBox | null = shouldAvoid
    ? win.isSimulated
      ? { left: 0, top: 0, width: win.width, height: win.height }
      : containerBox
    : null;

  const projectedHinge =
    shouldAvoid && win.segments.length >= 2
      ? projectHingeToContainer(win.segments, effectiveBox, 'vertical')
      : null;

  let wrapperStyle: React.CSSProperties | undefined;
  if (shouldAvoid) {
    if (projectedHinge && projectedHinge.intersects && effectiveBox) {
      wrapperStyle =
        avoidHingeOnBook === 'start'
          ? { paddingRight: `${Math.max(0, effectiveBox.width - projectedHinge.startPx)}px` }
          : { paddingLeft: `${Math.max(0, projectedHinge.startPx + projectedHinge.gapPx)}px` };
    } else if (!projectedHinge) {
      const overlayLayout = resolveFoldOverlayLayout(win, {
        strategy: avoidHingeOnBook === 'start' ? 'start-segment' : 'end-segment',
      });
      if (overlayLayout.constrained) {
        wrapperStyle = {
          paddingLeft: `${overlayLayout.insetLeft}px`,
          paddingRight: `${overlayLayout.insetRight}px`,
        };
      }
    }
  }

  return (
    <div
      ref={containerRef}
      style={wrapperStyle}
      className={cn('flex w-full justify-center', className)}
    >
      <div style={{ maxWidth: `${maxWidth}px` }} className="w-full min-w-0">
        {children}
      </div>
    </div>
  );
}

export interface OrangeThreePaneLayoutProps {
  primary: React.ReactNode;
  detail: React.ReactNode;
  inspector: React.ReactNode;
  inspectorTitle?: string;
  inspectorOpen: boolean;
  onInspectorOpenChange?: (open: boolean) => void;
  minThreePaneWidth?: number;
  maxPrimaryWidth?: number;
  maxInspectorWidth?: number;
  showHingeGuide?: boolean;
  showDetailOnCompact?: boolean;
  activePane?: OrangeTwoPaneActivePane;
  defaultActivePane?: OrangeTwoPaneActivePane;
  onActivePaneChange?: (pane: OrangeTwoPaneActivePane) => void;
  onSinglePaneChange?: (isSinglePane: boolean) => void;
  splitBehavior?: OrangeTwoPaneSplitBehavior;
  minPrimaryWidth?: number;
  minDetailWidth?: number;
  defaultPrimaryWidth?: number;
  compactDetailMode?: OrangeTwoPaneCompactDetailMode;
  detailSheetTitle?: React.ReactNode;
  collapsiblePrimary?: boolean;
  resizable?: boolean;
  persistKey?: string;
  tabletopOrder?: 'detail-top' | 'primary-top';
  useContainerWidth?: boolean;
  simulatedWidth?: number;
  className?: string;
}

/**
 * 三栏工作台骨架（单一稳定根容器 + 稳定 Portal 挂载，跨断点或开关 inspectorOpen 均不卸载 primary/detail/inspector）：
 * - 容器净宽 `>= minThreePaneWidth`（容器模式默认 `1160px`，兼容 `1440px` 视口扣除 `224px` 侧栏；模拟态默认 `1440px`）进入三栏同屏
 * - 窄于阈值时复用 `OrangeTwoPaneLayout`，右侧检查器平滑迁移至 `OrangeSheet` 抽屉并保持内部状态不丢失
 */
export function OrangeThreePaneLayout({
  primary,
  detail,
  inspector,
  inspectorTitle,
  inspectorOpen,
  onInspectorOpenChange,
  minThreePaneWidth,
  maxPrimaryWidth = 300,
  maxInspectorWidth = 320,
  showHingeGuide,
  showDetailOnCompact = false,
  activePane,
  defaultActivePane,
  onActivePaneChange,
  onSinglePaneChange,
  splitBehavior,
  minPrimaryWidth,
  minDetailWidth,
  defaultPrimaryWidth,
  compactDetailMode,
  detailSheetTitle,
  collapsiblePrimary,
  resizable,
  persistKey,
  tabletopOrder,
  useContainerWidth,
  simulatedWidth,
  className,
}: OrangeThreePaneLayoutProps) {
  const locale = useOrangeLocale();
  const parentPortalContainer = useOrangePortalContainer();
  const resolvedInspectorTitle = inspectorTitle ?? locale.layout.inspector;
  const rootRef = useRef<HTMLDivElement | null>(null);
  const inlineInspectorSlotRef = useRef<HTMLDivElement | null>(null);
  const sheetInspectorSlotRef = useRef<HTMLDivElement | null>(null);
  const [sheetDialogEl, setSheetDialogEl] = useState<HTMLDialogElement | null>(null);
  const isClient = useIsClient();
  const inspectorHostRef = useRef<HTMLDivElement | null>(null);
  if (isClient && !inspectorHostRef.current) {
    inspectorHostRef.current = createStablePortalHost();
  }
  const inspectorHost = isClient ? inspectorHostRef.current : null;
  const win = useOrangeWindow(simulatedWidth, rootRef);
  const resolvedMinThreePane = minThreePaneWidth ?? (win.isSimulated ? 1440 : 1160);
  const [containerFitsThreePane, setContainerFitsThreePane] = useState<boolean | null>(null);

  const setSheetDialogRef = useCallback((el: HTMLDialogElement | null) => {
    setSheetDialogEl(el);
  }, []);

  // Measure root directly because useOrangeWindow buckets jump from 900 -> 1440 without stopping at 1160
  useEffect(() => {
    if (win.isSimulated) {
      setContainerFitsThreePane(null);
      return;
    }
    const el = rootRef.current;
    if (!el) return;

    const measure = () => {
      const w = Math.round(el.getBoundingClientRect().width);
      if (w <= 0) return;
      const fits = w >= resolvedMinThreePane;
      setContainerFitsThreePane((prev) => (prev === fits ? prev : fits));
    };

    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [win.isSimulated, resolvedMinThreePane]);

  const isThreePane = win.isSimulated
    ? win.width >= resolvedMinThreePane
    : containerFitsThreePane !== null
      ? containerFitsThreePane
      : win.width >= resolvedMinThreePane;

  const [lastThreePane, setLastThreePane] = useState(isThreePane);
  const autoCollapsedRef = useRef(false);
  const prevInspectorOpenRef = useRef(inspectorOpen);
  const transitioningFromThreePane = lastThreePane && !isThreePane;

  useEffect(() => {
    const wasThreePane = lastThreePane;

    if (wasThreePane !== isThreePane) {
      if (wasThreePane && !isThreePane) {
        if (inspectorOpen) {
          autoCollapsedRef.current = true;
          onInspectorOpenChange?.(false);
        }
      } else if (!wasThreePane && isThreePane) {
        if (autoCollapsedRef.current && !inspectorOpen) {
          autoCollapsedRef.current = false;
          onInspectorOpenChange?.(true);
        } else {
          autoCollapsedRef.current = false;
        }
      }
      setLastThreePane(isThreePane);
    } else if (!isThreePane && !prevInspectorOpenRef.current && inspectorOpen) {
      // User explicitly reopened the inspector sheet while narrow; clear pending auto-restore
      autoCollapsedRef.current = false;
    }

    prevInspectorOpenRef.current = inspectorOpen;
  }, [lastThreePane, isThreePane, inspectorOpen, onInspectorOpenChange]);

  // Migrate the single stable portal host between inline aside and OrangeSheet body without unmounting {inspector}
  useIsomorphicLayoutEffect(() => {
    if (!inspectorHost) return;
    const target = isThreePane
      ? inlineInspectorSlotRef.current
      : sheetInspectorSlotRef.current;
    if (target) {
      movePortalHostPreservingScroll(inspectorHost, target);
    }
  }, [inspectorHost, isThreePane]);

  const showInlineInspector = isThreePane && inspectorOpen;
  useOrangeRailMinimizeRequest(showInlineInspector && win.isFoldInner);
  const sheetOpen = inspectorOpen && !isThreePane && !transitioningFromThreePane;
  const safeMaxInspector = Math.max(0, maxInspectorWidth);
  const minInspector = Math.min(260, safeMaxInspector);

  return (
    <div
      ref={rootRef}
      style={{
        gridTemplateColumns: showInlineInspector
          ? `minmax(0, 1fr) minmax(${minInspector}px, ${safeMaxInspector}px)`
          : 'minmax(0, 1fr)',
      }}
      className={cn('grid w-full min-w-0', showInlineInspector && 'gap-3.5', className)}
    >
      <OrangeTwoPaneLayout
        key="two-pane"
        primary={primary}
        detail={detail}
        maxMasterWidth={maxPrimaryWidth}
        showHingeGuide={showHingeGuide}
        showDetailOnCompact={showDetailOnCompact}
        activePane={activePane}
        defaultActivePane={defaultActivePane}
        onActivePaneChange={onActivePaneChange}
        onSinglePaneChange={onSinglePaneChange}
        splitBehavior={splitBehavior}
        minPrimaryWidth={minPrimaryWidth}
        minDetailWidth={minDetailWidth}
        defaultPrimaryWidth={defaultPrimaryWidth}
        compactDetailMode={compactDetailMode}
        detailSheetTitle={detailSheetTitle}
        collapsiblePrimary={collapsiblePrimary}
        resizable={resizable}
        persistKey={persistKey}
        tabletopOrder={tabletopOrder}
        useContainerWidth={useContainerWidth}
        simulatedWidth={simulatedWidth}
      />

      <aside
        key="inspector-inline"
        ref={inlineInspectorSlotRef}
        aria-label={resolvedInspectorTitle}
        className={cn('min-w-0', !showInlineInspector && 'hidden')}
      >
        {!inspectorHost ? inspector : null}
      </aside>

      <OrangeSheet
        key="inspector-sheet"
        ref={setSheetDialogRef}
        open={sheetOpen}
        onOpenChange={(open) => {
          if (!open) autoCollapsedRef.current = false;
          onInspectorOpenChange?.(open);
        }}
        title={resolvedInspectorTitle}
        side="auto"
        style={{ '--orange-sheet-w': `${safeMaxInspector}px` } as React.CSSProperties}
      >
        <div
          ref={sheetInspectorSlotRef}
          data-orange-pane="inspector-sheet-body"
          className="min-w-0"
        />
      </OrangeSheet>

      {inspectorHost
        ? createPortal(
            <OrangePortalProvider value={isThreePane ? (parentPortalContainer ?? null) : sheetDialogEl}>
              {inspector}
            </OrangePortalProvider>,
            inspectorHost,
          )
        : null}
    </div>
  );
}
