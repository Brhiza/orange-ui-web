import React from 'react';
import { cn } from '../components/cn.js';
import { OrangeSheet } from '../components/OrangeDialog.js';
import { useOrangeWindow, type OrangeFormFactor } from '../theme/useOrangeWindow.js';
import { OrangeTwoPaneLayout } from './OrangeTwoPaneLayout.js';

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
  gap?: number;
  simulatedWidth?: number;
  className?: string;
}

/**
 * 全端自适应列数网格（默认外屏 1 列、Fold6 展开 2 列、桌面 3 列、超宽屏 4 列）。
 */
export function OrangeAdaptiveColumns({
  children,
  compactColumns = 1,
  foldColumns = 2,
  desktopColumns = 3,
  ultrawideColumns = 4,
  gap = 12,
  simulatedWidth,
  className,
}: OrangeAdaptiveColumnsProps) {
  const win = useOrangeWindow(simulatedWidth);
  const cols = resolveAdaptiveColumnCount(
    win.formFactor,
    compactColumns,
    foldColumns,
    desktopColumns,
    ultrawideColumns,
  );

  return (
    <div
      style={{
        gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
        gap: `${gap}px`,
      }}
      className={cn('grid w-full', className)}
    >
      {children}
    </div>
  );
}

export interface OrangeCenteredContentProps {
  children: React.ReactNode;
  maxWidth?: number;
  className?: string;
}

/**
 * 大屏/折叠屏单栏内容居中限宽容器（外屏全宽铺满，展开态与桌面端限宽居中）。
 */
export function OrangeCenteredContent({
  children,
  maxWidth = 640,
  className,
}: OrangeCenteredContentProps) {
  return (
    <div className={cn('flex w-full justify-center', className)}>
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
 * 三栏工作台骨架：
 * - `>= 1440px`（超宽屏）：左目录 + 中工作区 + 右检查器三栏同屏
 * - `< 1440px`：复用 `OrangeTwoPaneLayout`，右侧检查器自动收纳为 `OrangeSheet` 抽屉
 */
export function OrangeThreePaneLayout({
  primary,
  detail,
  inspector,
  inspectorTitle = '检查器',
  inspectorOpen,
  onInspectorOpenChange,
  maxPrimaryWidth = 300,
  maxInspectorWidth = 320,
  showHingeGuide,
  showDetailOnCompact = false,
  simulatedWidth,
  className,
}: OrangeThreePaneLayoutProps) {
  const win = useOrangeWindow(simulatedWidth);
  const prevThreePaneRef = React.useRef(win.useThreePaneLayout);

  React.useEffect(() => {
    const wasThreePane = prevThreePaneRef.current;
    prevThreePaneRef.current = win.useThreePaneLayout;
    if (wasThreePane && !win.useThreePaneLayout && inspectorOpen) {
      onInspectorOpenChange?.(false);
    }
  }, [win.useThreePaneLayout, inspectorOpen, onInspectorOpenChange]);

  const sheetOpen = inspectorOpen && !win.useThreePaneLayout && !prevThreePaneRef.current;

  if (win.useThreePaneLayout && inspectorOpen) {
    return (
      <div
        style={{
          gridTemplateColumns: `minmax(240px, ${maxPrimaryWidth}px) minmax(0, 1fr) minmax(260px, ${maxInspectorWidth}px)`,
        }}
        className={cn('grid gap-3.5', className)}
      >
        <div className="min-w-0">{primary}</div>
        <div className="min-w-0">{detail}</div>
        <div className="min-w-0">{inspector}</div>
      </div>
    );
  }

  return (
    <>
      <OrangeTwoPaneLayout
        primary={primary}
        detail={detail}
        maxMasterWidth={maxPrimaryWidth}
        showHingeGuide={showHingeGuide}
        showDetailOnCompact={showDetailOnCompact}
        simulatedWidth={simulatedWidth}
        className={className}
      />
      <OrangeSheet
        open={sheetOpen}
        onOpenChange={(open) => onInspectorOpenChange?.(open)}
        title={inspectorTitle}
        side="right"
        style={{ '--orange-sheet-w': `${maxInspectorWidth}px` } as React.CSSProperties}
      >
        {inspector}
      </OrangeSheet>
    </>
  );
}
