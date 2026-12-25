import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { cn } from '../components/cn.js';
import {
  useOrangeFoldSimulationViewport,
  useOrangeWindow,
} from '../theme/useOrangeWindow.js';
import { useOrangeRailMinimizeRequest } from './OrangeAdaptiveScaffold.js';
import { projectHingeToContainer, type OrangeContainerBox } from './OrangeTwoPaneLayout.js';

export type OrangeFoldStageHeightMode = 'viewport' | 'fill' | 'auto';

export interface OrangeFoldStageLayoutProps {
  stage: React.ReactNode;
  controls: React.ReactNode;
  header?: React.ReactNode;
  flatControlsPlacement?: 'bottom' | 'end';
  desktopControlsPlacement?: 'bottom' | 'end';
  splitOnBook?: boolean;
  controlsSize?: number;
  heightMode?: OrangeFoldStageHeightMode;
  simulatedWidth?: number;
  showHingeGuide?: boolean;
  className?: string;
}

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/**
 * 画布 + 操控盘舞台布局（专攻 AI 对话、暗房修图、音视频播放器）：
 * - 单一稳定根容器 + 固定 `key="header" / "stage" / "hinge" / "controls"` 槽位，跨姿态切换零卸载
 * - 外屏与 841px 平展默认「大画布 + 底部紧凑操控」（避免把方形内屏硬劈左右）
 * - `tabletop` 悬停半折自动沿物理横折痕切为「上屏纯画布、下屏纯操控盘」
 * - 桌面 `>= 900px` 默认「左画布 + 右工具盘」
 */
export function OrangeFoldStageLayout({
  stage,
  controls,
  header,
  flatControlsPlacement = 'bottom',
  desktopControlsPlacement = 'end',
  splitOnBook = false,
  controlsSize = 320,
  heightMode = 'viewport',
  simulatedWidth,
  showHingeGuide,
  className,
}: OrangeFoldStageLayoutProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const headerRef = useRef<HTMLDivElement | null>(null);
  const simViewportRef = useOrangeFoldSimulationViewport();
  const win = useOrangeWindow(simulatedWidth, containerRef);
  const viewportWin = useOrangeWindow(simulatedWidth);
  const [containerBox, setContainerBox] = useState<OrangeContainerBox | null>(null);
  const [simTopOffset, setSimTopOffset] = useState<number>(0);
  const [headerHeight, setHeaderHeight] = useState<number>(0);

  const wantsTabletop =
    win.posture === 'tabletop' ||
    (win.hinge.isSeparating && win.hinge.orientation === 'horizontal');
  const wantsBookSplit =
    splitOnBook &&
    !wantsTabletop &&
    (win.posture === 'book' || (win.hinge.isSeparating && win.hinge.orientation === 'vertical'));
  const shouldMeasureBox =
    (!win.isSimulated && (wantsTabletop || wantsBookSplit)) ||
    (win.isSimulated && wantsTabletop && simViewportRef !== null);

  useEffect(() => {
    if (!shouldMeasureBox) return;
    const el = containerRef.current;
    if (!el) return;

    const measure = () => {
      const r = el.getBoundingClientRect();
      if (win.isSimulated && simViewportRef?.current) {
        const simR = simViewportRef.current.getBoundingClientRect();
        const scaleY = simR.height > 0 ? simR.height / Math.max(1, win.height) : 1;
        const nextOffset = Math.max(0, Math.round((r.top - simR.top) / Math.max(0.01, scaleY)));
        setSimTopOffset((prev) => (prev === nextOffset ? prev : nextOffset));
      }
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
  }, [shouldMeasureBox, win.isSimulated, win.width, win.height, simViewportRef]);

  const effectiveBox: OrangeContainerBox | null =
    wantsTabletop || wantsBookSplit
      ? win.isSimulated
        ? { left: 0, top: 0, width: win.width, height: win.height }
        : containerBox
      : null;

  const projectedHinge =
    (wantsTabletop || wantsBookSplit) && win.segments.length >= 2
      ? projectHingeToContainer(
          win.segments,
          effectiveBox,
          wantsTabletop ? 'horizontal' : 'vertical',
        )
      : null;

  const isTabletop = wantsTabletop && (projectedHinge === null || projectedHinge.intersects);
  const isBookSplit = wantsBookSplit && (projectedHinge === null || projectedHinge.intersects);
  const hasHeader = Boolean(header);

  // Measure only the header element (never container height) to prevent ResizeObserver feedback drift
  useIsomorphicLayoutEffect(() => {
    if (!isTabletop || !hasHeader) {
      setHeaderHeight((prev) => (prev === 0 ? prev : 0));
      return;
    }
    const headerEl = headerRef.current;
    if (!headerEl) return;
    const measureHeader = () => {
      const next = Math.max(0, Math.round(headerEl.getBoundingClientRect().height));
      setHeaderHeight((prev) => (prev === next ? prev : next));
    };
    measureHeader();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measureHeader);
    ro.observe(headerEl);
    return () => ro.disconnect();
  }, [isTabletop, hasHeader]);

  // Honor desktopControlsPlacement="end" inside narrow centered containers on real desktop viewports
  const isDesktopLayout =
    win.usePermanentSidebar || (viewportWin.usePermanentSidebar && win.width >= 640);
  const placement: 'bottom' | 'end' = isDesktopLayout
    ? desktopControlsPlacement
    : win.isFoldInner
      ? flatControlsPlacement
      : 'bottom';
  const isSideControls = !isTabletop && !isBookSplit && placement === 'end';
  useOrangeRailMinimizeRequest(isSideControls && win.isFoldInner);
  const safeControlsSize = Math.max(200, Math.round(controlsSize));
  const guideVisible = showHingeGuide ?? (win.isSimulated && win.hinge.isSeparating);

  let rootStyle: React.CSSProperties;
  let headerStyle: React.CSSProperties;
  let stageStyle: React.CSSProperties;
  let hingeStyle: React.CSSProperties | undefined;
  let controlsStyle: React.CSSProperties;

  if (isTabletop) {
    const gap =
      projectedHinge && projectedHinge.intersects
        ? projectedHinge.gapPx
        : Math.max(win.hinge.height, 16);
    if (heightMode === 'auto') {
      rootStyle = {
        gridTemplateColumns: 'minmax(0, 1fr)',
        gridTemplateRows: `${hasHeader ? 'auto ' : ''}auto ${gap}px auto`,
      };
    } else if (
      heightMode === 'fill' &&
      !win.isSimulated &&
      projectedHinge &&
      projectedHinge.intersects
    ) {
      const stagePx = Math.max(0, projectedHinge.startPx - headerHeight);
      rootStyle = {
        gridTemplateColumns: 'minmax(0, 1fr)',
        gridTemplateRows: `${hasHeader ? 'auto ' : ''}${stagePx}px ${gap}px minmax(0, 1fr)`,
      };
    } else {
      const topOffset = win.isSimulated ? simTopOffset : Math.max(0, containerBox?.top ?? 0);
      const availH = Math.max(1, win.height - topOffset);
      let stageFr: number;
      let controlsFr: number;
      if (!win.isSimulated && projectedHinge && projectedHinge.intersects) {
        stageFr = Math.max(1, Math.round(projectedHinge.startPx - headerHeight));
        controlsFr = Math.max(1, Math.round(availH - (projectedHinge.startPx + gap)));
      } else {
        const ratio = Math.min(Math.max(win.hinge.primaryRatio || 0.5, 0.3), 0.7);
        stageFr = Math.max(1, Math.round(ratio * 100));
        controlsFr = Math.max(1, 100 - stageFr);
      }
      rootStyle = {
        gridTemplateColumns: 'minmax(0, 1fr)',
        gridTemplateRows: `${hasHeader ? 'auto ' : ''}minmax(0, ${stageFr}fr) ${gap}px minmax(0, ${controlsFr}fr)`,
        ...(heightMode === 'viewport' && !win.isSimulated && containerBox
          ? { maxHeight: `calc(100dvh - ${Math.max(0, containerBox.top)}px)` }
          : {}),
      };
    }
    const offset = hasHeader ? 1 : 0;
    headerStyle = { gridColumn: 1, gridRow: 1 };
    stageStyle = { gridColumn: 1, gridRow: 1 + offset };
    hingeStyle = { gridColumn: 1, gridRow: 2 + offset };
    controlsStyle = { gridColumn: 1, gridRow: 3 + offset };
  } else if (isBookSplit) {
    if (projectedHinge && projectedHinge.intersects) {
      rootStyle = {
        gridTemplateColumns: `${projectedHinge.startPx}px ${projectedHinge.gapPx}px minmax(0, 1fr)`,
        gridTemplateRows: hasHeader ? 'auto minmax(0, 1fr)' : 'minmax(0, 1fr)',
      };
    } else {
      const gap = Math.max(win.hinge.width, 16);
      const ratio = Math.min(Math.max(win.hinge.primaryRatio || 0.5, 0.3), 0.7);
      const leftFr = Math.round(ratio * 100);
      const rightFr = Math.max(1, 100 - leftFr);
      rootStyle = {
        gridTemplateColumns: `${leftFr}fr ${gap}px ${rightFr}fr`,
        gridTemplateRows: hasHeader ? 'auto minmax(0, 1fr)' : 'minmax(0, 1fr)',
      };
    }
    const contentRow = hasHeader ? 2 : 1;
    headerStyle = { gridColumn: '1 / -1', gridRow: 1 };
    stageStyle = { gridColumn: 1, gridRow: contentRow };
    hingeStyle = { gridColumn: 2, gridRow: contentRow };
    controlsStyle = { gridColumn: 3, gridRow: contentRow };
  } else if (isSideControls) {
    rootStyle = {
      gridTemplateColumns: `minmax(0, 1fr) min(${safeControlsSize}px, 45%)`,
      gridTemplateRows: hasHeader ? 'auto minmax(0, 1fr)' : 'minmax(0, 1fr)',
    };
    const contentRow = hasHeader ? 2 : 1;
    headerStyle = { gridColumn: '1 / -1', gridRow: 1 };
    stageStyle = { gridColumn: 1, gridRow: contentRow };
    controlsStyle = { gridColumn: 2, gridRow: contentRow };
  } else {
    rootStyle = {
      gridTemplateColumns: 'minmax(0, 1fr)',
      gridTemplateRows: hasHeader ? 'auto minmax(0, 1fr) auto' : 'minmax(0, 1fr) auto',
    };
    const stageRow = hasHeader ? 2 : 1;
    headerStyle = { gridColumn: 1, gridRow: 1 };
    stageStyle = { gridColumn: 1, gridRow: stageRow };
    controlsStyle = { gridColumn: 1, gridRow: stageRow + 1 };
  }

  return (
    <div
      ref={containerRef}
      style={rootStyle}
      className={cn(
        'relative grid min-w-0 w-full',
        heightMode === 'fill' && 'h-full flex-1 min-h-0',
        heightMode === 'viewport' && 'flex-1 min-h-0',
        !isTabletop && !isBookSplit && 'gap-3',
        className,
      )}
    >
      <div
        key="header"
        ref={headerRef}
        style={headerStyle}
        className={cn('min-w-0 shrink-0', !hasHeader && 'hidden')}
      >
        {header}
      </div>

      <div
        key="stage"
        data-orange-stage="canvas"
        style={stageStyle}
        className="min-h-0 min-w-0 overflow-auto"
      >
        {stage}
      </div>

      <div
        key="hinge"
        aria-hidden="true"
        style={hingeStyle}
        className={cn(
          isTabletop || isBookSplit ? 'flex items-center justify-center' : 'hidden',
          isTabletop && guideVisible && 'orange-hinge-guide orange-hinge-guide-horizontal',
          isBookSplit && guideVisible && 'orange-hinge-guide orange-hinge-guide-vertical',
        )}
      />

      <div
        key="controls"
        data-orange-stage="controls"
        style={controlsStyle}
        className={cn(
          'min-w-0',
          isTabletop || isBookSplit || isSideControls ? 'min-h-0 overflow-y-auto' : 'shrink-0',
        )}
      >
        {controls}
      </div>
    </div>
  );
}
