import React, { useEffect, useRef, useState } from 'react';
import { cn } from '../components/cn.js';
import { useOrangeWindow, type OrangeViewportSegment } from '../theme/useOrangeWindow.js';

export interface OrangeTwoPaneLayoutProps {
  primary: React.ReactNode;
  detail: React.ReactNode;
  showDetailOnCompact?: boolean;
  maxMasterWidth?: number;
  showHingeGuide?: boolean;
  useContainerWidth?: boolean;
  simulatedWidth?: number;
  className?: string;
}

interface ContainerBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

function projectHingeToContainer(
  segments: OrangeViewportSegment[],
  rect: ContainerBox | null,
  axis: 'vertical' | 'horizontal',
): { intersects: boolean; startPx: number; gapPx: number } | null {
  if (!rect || segments.length < 2) return null;
  const containerSpan = axis === 'vertical' ? rect.width : rect.height;
  if (containerSpan <= 0) return null;

  const sorted = [...segments].sort((a, b) => a.left - b.left || a.top - b.top);
  const seg0 = sorted[0];
  const seg1 = sorted[1];

  const hingeStart =
    axis === 'vertical' ? seg0.left + seg0.width - rect.left : seg0.top + seg0.height - rect.top;
  const hingeEnd = axis === 'vertical' ? seg1.left - rect.left : seg1.top - rect.top;

  if (hingeEnd <= 0 || hingeStart >= containerSpan) {
    return { intersects: false, startPx: 0, gapPx: 0 };
  }

  const rawGap = Math.max(0, hingeEnd - hingeStart);
  const gapPx = Math.max(Math.round(rawGap), 16);
  const center = (hingeStart + hingeEnd) / 2;
  const startPx = Math.max(0, Math.round(center - gapPx / 2));

  if (startPx <= 0 || startPx + gapPx >= containerSpan) {
    return { intersects: false, startPx: 0, gapPx: 0 };
  }

  return { intersects: true, startPx, gapPx };
}

/**
 * 折叠屏与桌面主从双栏分屏骨架（单一稳定根容器 + 固定 key 槽位，跨形态零卸载子树）：
 * - `tabletop`（横向铰链悬停态）：上屏详情 + 中间铰链避让区 + 下屏主控制区（各自独立滚动）
 * - `book`（竖向铰链书本态）：将视口 segments 投影至容器局部坐标，精准避让物理折痕
 * - `fold-inner`（`600–899px` 平铺）：`4:6` 主从双栏
 * - `desktop`（`>= 900px` 无铰链）：左栏封顶 `maxMasterWidth`（默认 `360px`）+ 右侧铺满
 * - `phone`（`< 600px`）：根据 `showDetailOnCompact` 单栏显隐切换（不卸载隐藏侧）
 */
export function OrangeTwoPaneLayout({
  primary,
  detail,
  showDetailOnCompact = false,
  maxMasterWidth = 360,
  showHingeGuide,
  useContainerWidth = false,
  simulatedWidth,
  className,
}: OrangeTwoPaneLayoutProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const win = useOrangeWindow(simulatedWidth, useContainerWidth ? containerRef : undefined);
  const [containerBox, setContainerBox] = useState<ContainerBox | null>(null);

  const wantsTabletop =
    win.posture === 'tabletop' ||
    (win.hinge.isSeparating && win.hinge.orientation === 'horizontal');
  const wantsBook =
    !wantsTabletop &&
    (win.posture === 'book' || (win.hinge.isSeparating && win.hinge.orientation === 'vertical'));
  const shouldMeasureBox = !win.isSimulated && (wantsTabletop || wantsBook) && win.segments.length >= 2;

  useEffect(() => {
    if (!shouldMeasureBox) return;
    const el = containerRef.current;
    if (!el) return;

    const measure = () => {
      const r = el.getBoundingClientRect();
      const next: ContainerBox = {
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

  const projectedHinge =
    shouldMeasureBox
      ? projectHingeToContainer(
          win.segments,
          containerBox,
          wantsTabletop ? 'horizontal' : 'vertical',
        )
      : null;

  const isTabletop = wantsTabletop && (projectedHinge === null || projectedHinge.intersects);
  const isBook = wantsBook && (projectedHinge === null || projectedHinge.intersects);
  const isSingleCompact = !isTabletop && !isBook && !win.useTwoPaneLayout;
  const guideVisible = showHingeGuide ?? (win.isSimulated && win.hinge.isSeparating);

  const safeMaxMaster = Math.max(0, maxMasterWidth);
  const minMaster = Math.min(260, safeMaxMaster);

  let rootStyle: React.CSSProperties;
  let primaryStyle: React.CSSProperties;
  let hingeStyle: React.CSSProperties | undefined;
  let detailStyle: React.CSSProperties;

  if (isTabletop) {
    if (projectedHinge && projectedHinge.intersects) {
      rootStyle = {
        gridTemplateColumns: 'minmax(0, 1fr)',
        gridTemplateRows: `${projectedHinge.startPx}px ${projectedHinge.gapPx}px minmax(0, 1fr)`,
      };
    } else {
      const gap = Math.max(win.hinge.height, 16);
      const ratio = Math.min(Math.max(win.hinge.primaryRatio || 0.5, 0.3), 0.7);
      const topFr = Math.round(ratio * 100);
      const bottomFr = Math.max(1, 100 - topFr);
      rootStyle = {
        gridTemplateColumns: 'minmax(0, 1fr)',
        gridTemplateRows: `${topFr}fr ${gap}px ${bottomFr}fr`,
      };
    }
    detailStyle = { gridColumn: 1, gridRow: 1 };
    hingeStyle = { gridColumn: 1, gridRow: 2 };
    primaryStyle = { gridColumn: 1, gridRow: 3 };
  } else if (isBook) {
    if (projectedHinge && projectedHinge.intersects) {
      rootStyle = {
        gridTemplateColumns: `${projectedHinge.startPx}px ${projectedHinge.gapPx}px minmax(0, 1fr)`,
        gridTemplateRows: 'minmax(0, 1fr)',
      };
    } else {
      const gap = Math.max(win.hinge.width, 16);
      const ratio = Math.min(Math.max(win.hinge.primaryRatio || 0.5, 0.3), 0.7);
      const leftFr = Math.round(ratio * 100);
      const rightFr = Math.max(1, 100 - leftFr);
      rootStyle = {
        gridTemplateColumns: `${leftFr}fr ${gap}px ${rightFr}fr`,
        gridTemplateRows: 'minmax(0, 1fr)',
      };
    }
    primaryStyle = { gridColumn: 1, gridRow: 1 };
    hingeStyle = { gridColumn: 2, gridRow: 1 };
    detailStyle = { gridColumn: 3, gridRow: 1 };
  } else if (isSingleCompact) {
    rootStyle = {
      gridTemplateColumns: 'minmax(0, 1fr)',
      gridTemplateRows: 'minmax(0, 1fr)',
    };
    primaryStyle = { gridColumn: 1, gridRow: 1 };
    detailStyle = { gridColumn: 1, gridRow: 1 };
  } else {
    rootStyle = {
      gridTemplateColumns: win.usePermanentSidebar
        ? `minmax(${minMaster}px, ${safeMaxMaster}px) minmax(0, 1fr)`
        : '4fr 6fr',
      gridTemplateRows: 'minmax(0, 1fr)',
    };
    primaryStyle = { gridColumn: 1, gridRow: 1 };
    detailStyle = { gridColumn: 2, gridRow: 1 };
  }

  return (
    <div
      ref={containerRef}
      style={rootStyle}
      className={cn(
        'grid min-w-0 w-full',
        isTabletop && 'min-h-0 max-h-[calc(100dvh-88px)]',
        !isTabletop && !isBook && !isSingleCompact && 'gap-3.5',
        className,
      )}
    >
      <div
        key="primary"
        style={primaryStyle}
        className={cn(
          'min-w-0',
          isTabletop && 'min-h-0 overflow-y-auto',
          isSingleCompact && showDetailOnCompact && 'hidden',
        )}
      >
        {primary}
      </div>
      <div
        key="hinge"
        aria-hidden="true"
        style={hingeStyle}
        className={cn(
          isTabletop || isBook ? 'flex items-center justify-center' : 'hidden',
          isTabletop && guideVisible && 'orange-hinge-guide orange-hinge-guide-horizontal',
          isBook && guideVisible && 'orange-hinge-guide orange-hinge-guide-vertical',
        )}
      />
      <div
        key="detail"
        style={detailStyle}
        className={cn(
          'min-w-0',
          isTabletop && 'min-h-0 overflow-y-auto',
          isSingleCompact && !showDetailOnCompact && 'hidden',
        )}
      >
        {detail}
      </div>
    </div>
  );
}
