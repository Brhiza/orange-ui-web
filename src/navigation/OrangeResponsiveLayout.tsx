import React, { useEffect, useRef, useState } from 'react';
import { cn } from '../components/cn.js';
import { OrangeSheet } from '../components/OrangeDialog.js';
import { resolveFoldOverlayLayout } from '../components/useFoldSafeOverlay.js';
import { useOrangeLocale } from '../theme/OrangeLocaleContext.js';
import {
  useOrangeFoldSimulation,
  useOrangeWindow,
  type OrangeFormFactor,
} from '../theme/useOrangeWindow.js';
import {
  OrangeTwoPaneLayout,
  projectHingeToContainer,
  type OrangeContainerBox,
} from './OrangeTwoPaneLayout.js';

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

export interface OrangeAdaptiveColumnsProps {
  children: React.ReactNode;
  compactColumns?: number;
  foldColumns?: number;
  desktopColumns?: number;
  ultrawideColumns?: number;
  minItemWidth?: number;
  alignToHinge?: boolean;
  gap?: number;
  useContainerWidth?: boolean;
  simulatedWidth?: number;
  className?: string;
}

/**
 * 全端自适应列数网格：
 * - 无 `simulatedWidth` 时优先走 CSS `@container`（`.orange-container-inline`）及 `minItemWidth` 流式算列
 * - `alignToHinge` 在 `book` 半折态强制 2 列对齐物理竖铰链，列间距等于真实铰链宽，卡片绝不压折痕
 */
export function OrangeAdaptiveColumns({
  children,
  compactColumns = 1,
  foldColumns = 2,
  desktopColumns = 3,
  ultrawideColumns = 4,
  minItemWidth,
  alignToHinge = false,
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
    useContainerWidth || alignToHinge ? containerRef : undefined,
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
  const useCssContainerQueries = !useHingeGrid && !hasMinItemWidth && !isSimulatedMode;

  let gridStyle: React.CSSProperties;
  if (useHingeGrid) {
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
    if (isSimulatedMode) {
      const simCols = Math.max(1, Math.floor((win.width + gap) / (safeMin + gap)));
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
    gridStyle = {
      gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
      gap: `${gap}px`,
    };
  }

  return (
    <div ref={containerRef} className="orange-container-inline w-full min-w-0">
      <div
        style={gridStyle}
        className={cn(
          'grid w-full min-w-0',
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
  const win = useOrangeWindow();
  const shouldAvoid =
    avoidHingeOnBook !== 'none' && win.posture === 'book' && win.hinge.isSeparating;
  const overlayLayout = shouldAvoid
    ? resolveFoldOverlayLayout(win, {
        strategy: avoidHingeOnBook === 'start' ? 'start-segment' : 'end-segment',
      })
    : null;

  const wrapperStyle: React.CSSProperties | undefined =
    overlayLayout && overlayLayout.constrained
      ? {
          paddingLeft: `${overlayLayout.insetLeft}px`,
          paddingRight: `${overlayLayout.insetRight}px`,
        }
      : undefined;

  return (
    <div style={wrapperStyle} className={cn('flex w-full justify-center', className)}>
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
  maxPrimaryWidth?: number;
  maxInspectorWidth?: number;
  showHingeGuide?: boolean;
  showDetailOnCompact?: boolean;
  simulatedWidth?: number;
  className?: string;
}

/**
 * 三栏工作台骨架（单一稳定根容器 + 固定 key 槽位，跨 1440px 或开关 inspectorOpen 均不卸载 primary/detail）：
 * - 容器净宽 `>= 1440px`（超宽屏）：左目录 + 中工作区 + 右检查器三栏同屏（收起时隐藏但不卸载检查器）
 * - `< 1440px`：复用 `OrangeTwoPaneLayout`，右侧检查器自动收纳为 `OrangeSheet` 抽屉，并区分用户开关意图与断点自动收起
 */
export function OrangeThreePaneLayout({
  primary,
  detail,
  inspector,
  inspectorTitle,
  inspectorOpen,
  onInspectorOpenChange,
  maxPrimaryWidth = 300,
  maxInspectorWidth = 320,
  showHingeGuide,
  showDetailOnCompact = false,
  simulatedWidth,
  className,
}: OrangeThreePaneLayoutProps) {
  const locale = useOrangeLocale();
  const resolvedInspectorTitle = inspectorTitle ?? locale.layout.inspector;
  const rootRef = useRef<HTMLDivElement | null>(null);
  const win = useOrangeWindow(simulatedWidth, rootRef);
  const [lastThreePane, setLastThreePane] = useState(win.useThreePaneLayout);
  const autoCollapsedRef = useRef(false);
  const prevInspectorOpenRef = useRef(inspectorOpen);
  const transitioningFromThreePane = lastThreePane && !win.useThreePaneLayout;

  useEffect(() => {
    const wasThreePane = lastThreePane;
    const isThreePane = win.useThreePaneLayout;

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
  }, [lastThreePane, win.useThreePaneLayout, inspectorOpen, onInspectorOpenChange]);

  const showInlineInspector = win.useThreePaneLayout && inspectorOpen;
  const sheetOpen = inspectorOpen && !win.useThreePaneLayout && !transitioningFromThreePane;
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
        simulatedWidth={simulatedWidth}
      />
      {win.useThreePaneLayout ? (
        <aside
          key="inspector-inline"
          aria-label={resolvedInspectorTitle}
          className={cn('min-w-0', !inspectorOpen && 'hidden')}
        >
          {inspector}
        </aside>
      ) : (
        <OrangeSheet
          key="inspector-sheet"
          open={sheetOpen}
          onOpenChange={(open) => {
            if (!open) autoCollapsedRef.current = false;
            onInspectorOpenChange?.(open);
          }}
          title={resolvedInspectorTitle}
          side="right"
          style={{ '--orange-sheet-w': `${safeMaxInspector}px` } as React.CSSProperties}
        >
          {inspector}
        </OrangeSheet>
      )}
    </div>
  );
}
