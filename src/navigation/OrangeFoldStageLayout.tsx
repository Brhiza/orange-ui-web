import React, { useEffect, useRef, useState } from 'react';
import { cn } from '../components/cn.js';
import { useOrangeWindow } from '../theme/useOrangeWindow.js';
import { projectHingeToContainer, type OrangeContainerBox } from './OrangeTwoPaneLayout.js';

export interface OrangeFoldStageLayoutProps {
  stage: React.ReactNode;
  controls: React.ReactNode;
  header?: React.ReactNode;
  flatControlsPlacement?: 'bottom' | 'end';
  desktopControlsPlacement?: 'bottom' | 'end';
  splitOnBook?: boolean;
  controlsSize?: number;
  showHingeGuide?: boolean;
  className?: string;
}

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
  showHingeGuide,
  className,
}: OrangeFoldStageLayoutProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const win = useOrangeWindow(undefined, containerRef);
  const [containerBox, setContainerBox] = useState<OrangeContainerBox | null>(null);

  const wantsTabletop =
    win.posture === 'tabletop' ||
    (win.hinge.isSeparating && win.hinge.orientation === 'horizontal');
  const wantsBookSplit =
    splitOnBook &&
    !wantsTabletop &&
    (win.posture === 'book' || (win.hinge.isSeparating && win.hinge.orientation === 'vertical'));
  const shouldMeasureBox =
    !win.isSimulated && (wantsTabletop || wantsBookSplit) && win.segments.length >= 2;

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

  const placement: 'bottom' | 'end' = win.usePermanentSidebar
    ? desktopControlsPlacement
    : win.isFoldInner
      ? flatControlsPlacement
      : 'bottom';
  const isSideControls = !isTabletop && !isBookSplit && placement === 'end';
  const safeControlsSize = Math.max(200, Math.round(controlsSize));
  const guideVisible = showHingeGuide ?? (win.isSimulated && win.hinge.isSeparating);
  const hasHeader = Boolean(header);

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
    if (projectedHinge && projectedHinge.intersects && effectiveBox && effectiveBox.height > 0) {
      const bottomPx = Math.max(
        0,
        effectiveBox.height - (projectedHinge.startPx + projectedHinge.gapPx),
      );
      rootStyle = {
        gridTemplateColumns: 'minmax(0, 1fr)',
        gridTemplateRows: `${hasHeader ? 'auto ' : ''}minmax(0, 1fr) ${gap}px ${bottomPx}px`,
      };
    } else {
      const ratio = Math.min(Math.max(win.hinge.primaryRatio || 0.5, 0.3), 0.7);
      const topFr = Math.round(ratio * 100);
      const bottomFr = Math.max(1, 100 - topFr);
      rootStyle = {
        gridTemplateColumns: 'minmax(0, 1fr)',
        gridTemplateRows: `${hasHeader ? 'auto ' : ''}${topFr}fr ${gap}px ${bottomFr}fr`,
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
        'relative grid flex-1 min-h-0 min-w-0 w-full',
        !isTabletop && !isBookSplit && 'gap-3',
        className,
      )}
    >
      <div
        key="header"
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
