import React from 'react';
import { cn } from '../components/cn.js';
import { useOrangeWindow } from '../theme/useOrangeWindow.js';

export interface OrangeTwoPaneLayoutProps {
  primary: React.ReactNode;
  detail: React.ReactNode;
  showDetailOnCompact?: boolean;
  maxMasterWidth?: number;
  showHingeGuide?: boolean;
  simulatedWidth?: number;
  className?: string;
}

/**
 * 折叠屏与桌面主从双栏分屏骨架：
 * - `tabletop`（横向铰链悬停态）：上屏详情 + 中间铰链避让区 + 下屏主控制区
 * - `book`（竖向铰链书本态）：按铰链比例左右分屏并避让中缝折痕
 * - `fold-inner`（`600–899px` 平铺）：`4:6` 主从双栏
 * - `desktop`（`>= 900px` 无铰链）：左栏封顶 `maxMasterWidth`（默认 `360px`）+ 右侧铺满
 * - `phone`（`< 600px`）：根据 `showDetailOnCompact` 单栏切换
 */
export function OrangeTwoPaneLayout({
  primary,
  detail,
  showDetailOnCompact = false,
  maxMasterWidth = 360,
  showHingeGuide,
  simulatedWidth,
  className,
}: OrangeTwoPaneLayoutProps) {
  const win = useOrangeWindow(simulatedWidth);
  const isTabletop =
    win.posture === 'tabletop' ||
    (win.hinge.isSeparating && win.hinge.orientation === 'horizontal');
  const isBook =
    win.posture === 'book' ||
    (win.hinge.isSeparating && win.hinge.orientation === 'vertical');
  const guideVisible = showHingeGuide ?? (win.isSimulated && win.hinge.isSeparating);

  if (isTabletop) {
    const gap = Math.max(win.hinge.height, 16);
    const ratio = Math.min(Math.max(win.hinge.primaryRatio || 0.5, 0.3), 0.7);
    const topFr = Math.round(ratio * 100);
    const bottomFr = Math.max(1, 100 - topFr);
    return (
      <div
        style={{ gridTemplateRows: `${topFr}fr ${gap}px ${bottomFr}fr` }}
        className={cn('grid min-h-[380px] w-full', className)}
      >
        <div className="min-h-0 min-w-0">{detail}</div>
        <div
          aria-hidden="true"
          className={cn(
            'flex items-center justify-center',
            guideVisible && 'orange-hinge-guide orange-hinge-guide-horizontal',
          )}
        />
        <div className="min-h-0 min-w-0">{primary}</div>
      </div>
    );
  }

  if (isBook) {
    const gap = Math.max(win.hinge.width, 16);
    const ratio = Math.min(Math.max(win.hinge.primaryRatio || 0.5, 0.3), 0.7);
    const leftFr = Math.round(ratio * 100);
    const rightFr = Math.max(1, 100 - leftFr);
    return (
      <div
        style={{ gridTemplateColumns: `${leftFr}fr ${gap}px ${rightFr}fr` }}
        className={cn('grid w-full', className)}
      >
        <div className="min-w-0">{primary}</div>
        <div
          aria-hidden="true"
          className={cn(
            'flex items-center justify-center',
            guideVisible && 'orange-hinge-guide orange-hinge-guide-vertical',
          )}
        />
        <div className="min-w-0">{detail}</div>
      </div>
    );
  }

  if (!win.useTwoPaneLayout) {
    return (
      <div className={cn('w-full', className)}>
        {showDetailOnCompact ? detail : primary}
      </div>
    );
  }

  const gridStyle = win.usePermanentSidebar
    ? { gridTemplateColumns: `minmax(260px, ${maxMasterWidth}px) minmax(0, 1fr)` }
    : { gridTemplateColumns: '4fr 6fr' };

  return (
    <div style={gridStyle} className={cn('grid gap-3.5', className)}>
      <div className="min-w-0">{primary}</div>
      <div className="min-w-0">{detail}</div>
    </div>
  );
}
