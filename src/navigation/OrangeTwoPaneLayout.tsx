import React, { useCallback, useEffect, useRef, useState } from 'react';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { cn } from '../components/cn.js';
import { OrangeSheet } from '../components/OrangeDialog.js';
import { useControllableState } from '../components/useControllableState.js';
import { useOrangeLocale } from '../theme/OrangeLocaleContext.js';
import { useOrangeWindow, type OrangeViewportSegment } from '../theme/useOrangeWindow.js';

export interface OrangeTwoPaneLayoutProps {
  primary: React.ReactNode;
  detail: React.ReactNode;
  showDetailOnCompact?: boolean;
  activePane?: 'primary' | 'detail';
  defaultActivePane?: 'primary' | 'detail';
  onActivePaneChange?: (pane: 'primary' | 'detail') => void;
  splitBehavior?: 'auto' | 'always' | 'hinge-only';
  minPrimaryWidth?: number;
  minDetailWidth?: number;
  defaultPrimaryWidth?: number;
  maxMasterWidth?: number;
  compactDetailMode?: 'inline' | 'sheet';
  collapsiblePrimary?: boolean;
  resizable?: boolean;
  persistKey?: string;
  tabletopOrder?: 'detail-top' | 'primary-top';
  showHingeGuide?: boolean;
  useContainerWidth?: boolean;
  simulatedWidth?: number;
  className?: string;
}

export interface OrangeContainerBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

export function projectHingeToContainer(
  segments: OrangeViewportSegment[],
  rect: OrangeContainerBox | null,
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

const TWO_PANE_GAP_PX = 14;
const SEPARATOR_HIT_PX = 12;

function getStorageKey(persistKey: string): string {
  return `orange-ui:two-pane:${persistKey}`;
}

function readPersistedPrimaryWidth(persistKey: string): number | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(getStorageKey(persistKey));
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : null;
  } catch {
    return null;
  }
}

function writePersistedPrimaryWidth(persistKey: string, value: number | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (value === null) {
      window.localStorage.removeItem(getStorageKey(persistKey));
    } else {
      window.localStorage.setItem(getStorageKey(persistKey), String(Math.round(value)));
    }
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

/**
 * 折叠屏与桌面主从双栏分屏骨架（单一稳定根容器 + 固定 key 槽位，跨形态零卸载子树）：
 * - `tabletop`（横向铰链悬停态）：按 `tabletopOrder` 上下分屏 + 中间铰链避让区（各自独立滚动）
 * - `book`（竖向铰链书本态）：将视口/模拟态 segments 投影至容器局部坐标，精准避让物理折痕
 * - `auto` 护栏：平展态净宽 `< minPrimaryWidth + minDetailWidth + gap` 自动退化为单栏或 `OrangeSheet` 抽屉
 * - `hinge-only`：平展态不硬劈左右，仅物理半折拆栏；`always`：保持强制双栏
 * - 桌面/宽屏平展态支持 `collapsiblePrimary` 收起主栏与 `resizable` + `persistKey` 拖拽调宽
 */
export function OrangeTwoPaneLayout({
  primary,
  detail,
  showDetailOnCompact,
  activePane: controlledActivePane,
  defaultActivePane = 'primary',
  onActivePaneChange,
  splitBehavior = 'auto',
  minPrimaryWidth = 260,
  minDetailWidth = 380,
  defaultPrimaryWidth,
  maxMasterWidth = 360,
  compactDetailMode = 'inline',
  collapsiblePrimary = false,
  resizable = false,
  persistKey,
  tabletopOrder = 'detail-top',
  showHingeGuide,
  useContainerWidth = true,
  simulatedWidth,
  className,
}: OrangeTwoPaneLayoutProps) {
  const locale = useOrangeLocale();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const win = useOrangeWindow(simulatedWidth, useContainerWidth ? containerRef : undefined);
  const [containerBox, setContainerBox] = useState<OrangeContainerBox | null>(null);
  const [primaryCollapsed, setPrimaryCollapsed] = useState(false);
  const [customPrimaryWidth, setCustomPrimaryWidth] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [customSplitFits, setCustomSplitFits] = useState<boolean | null>(null);
  const measuredSpanRef = useRef<number>(0);
  const dragRef = useRef<{ startX: number; startWidth: number } | null>(null);

  const safeMaxMaster = Math.max(0, maxMasterWidth);
  const minMaster = Math.min(Math.max(0, minPrimaryWidth), safeMaxMaster);
  const safeMinDetail = Math.max(0, minDetailWidth);
  const splitThreshold = minMaster + safeMinDetail + TWO_PANE_GAP_PX;
  const resolvedDefaultMaster = Math.min(
    Math.max(defaultPrimaryWidth ?? 300, minMaster),
    safeMaxMaster,
  );

  // Defer localStorage read until mount to stay deterministic during SSR hydration
  useEffect(() => {
    if (!persistKey) {
      setCustomPrimaryWidth(null);
      return;
    }
    const stored = readPersistedPrimaryWidth(persistKey);
    if (stored !== null) {
      setCustomPrimaryWidth(Math.min(Math.max(stored, minMaster), safeMaxMaster));
    }
  }, [persistKey, minMaster, safeMaxMaster]);

  const controlledPane: 'primary' | 'detail' | undefined =
    controlledActivePane !== undefined
      ? controlledActivePane
      : showDetailOnCompact !== undefined
        ? showDetailOnCompact
          ? 'detail'
          : 'primary'
        : undefined;

  const [activePane, setActivePane] = useControllableState<'primary' | 'detail'>({
    value: controlledPane,
    defaultValue: defaultActivePane,
    onChange: onActivePaneChange,
  });

  const wantsTabletop =
    win.posture === 'tabletop' ||
    (win.hinge.isSeparating && win.hinge.orientation === 'horizontal');
  const wantsBook =
    !wantsTabletop &&
    (win.posture === 'book' || (win.hinge.isSeparating && win.hinge.orientation === 'vertical'));
  const shouldMeasureBox =
    (!win.isSimulated && (wantsTabletop || wantsBook) && win.segments.length >= 2) ||
    (!win.isSimulated && useContainerWidth && splitBehavior === 'auto');

  useEffect(() => {
    if (!shouldMeasureBox) return;
    const el = containerRef.current;
    if (!el) return;

    const measure = () => {
      const r = el.getBoundingClientRect();
      const width = Math.round(r.width);
      const height = Math.round(r.height);
      if (width > 0) {
        measuredSpanRef.current = width;
        const fits = width >= splitThreshold;
        setCustomSplitFits((prev) => (prev === fits ? prev : fits));
      }
      if ((wantsTabletop || wantsBook) && win.segments.length >= 2) {
        const next: OrangeContainerBox = {
          left: Math.round(r.left),
          top: Math.round(r.top),
          width,
          height,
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
      }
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
  }, [shouldMeasureBox, wantsTabletop, wantsBook, win.segments.length, win.width, win.height, splitThreshold]);

  const effectiveBox: OrangeContainerBox | null =
    wantsTabletop || wantsBook
      ? win.isSimulated
        ? { left: 0, top: 0, width: win.width, height: win.height }
        : containerBox
      : null;

  const projectedHinge =
    (wantsTabletop || wantsBook) && win.segments.length >= 2
      ? projectHingeToContainer(
          win.segments,
          effectiveBox,
          wantsTabletop ? 'horizontal' : 'vertical',
        )
      : null;

  const isTabletop = wantsTabletop && (projectedHinge === null || projectedHinge.intersects);
  const isBook = wantsBook && (projectedHinge === null || projectedHinge.intersects);

  let isSingleCompact = false;
  if (!isTabletop && !isBook) {
    if (splitBehavior === 'always') {
      isSingleCompact = false;
    } else if (splitBehavior === 'hinge-only') {
      isSingleCompact = true;
    } else {
      const fitsWidth =
        !win.isSimulated && useContainerWidth && customSplitFits !== null
          ? customSplitFits
          : win.width >= splitThreshold;
      isSingleCompact = !fitsWidth;
    }
  }

  const guideVisible = showHingeGuide ?? (win.isSimulated && win.hinge.isSeparating);
  const canCollapse = collapsiblePrimary && !isSingleCompact && !isTabletop && !isBook;
  const isCollapsed = canCollapse && primaryCollapsed;
  const isResizeEnabled = resizable && !isSingleCompact && !isTabletop && !isBook && !isCollapsed;

  const computeMaxAllowedPrimary = useCallback(() => {
    const liveW = measuredSpanRef.current || containerBox?.width || win.width;
    if (liveW > 0) {
      const byDetail = liveW - safeMinDetail - (resizable ? SEPARATOR_HIT_PX : TWO_PANE_GAP_PX);
      return Math.max(minMaster, Math.min(safeMaxMaster, Math.round(byDetail)));
    }
    return safeMaxMaster;
  }, [containerBox?.width, win.width, safeMinDetail, resizable, minMaster, safeMaxMaster]);

  const maxAllowedPrimary = computeMaxAllowedPrimary();
  const clampedCustomWidth =
    customPrimaryWidth !== null
      ? Math.min(Math.max(customPrimaryWidth, minMaster), maxAllowedPrimary)
      : null;
  const currentPrimaryPx = clampedCustomWidth ?? Math.min(resolvedDefaultMaster, maxAllowedPrimary);

  const commitPrimaryWidth = useCallback(
    (nextPx: number | null) => {
      if (nextPx === null) {
        setCustomPrimaryWidth(null);
        if (persistKey) writePersistedPrimaryWidth(persistKey, null);
        return;
      }
      const clamped = Math.min(Math.max(Math.round(nextPx), minMaster), computeMaxAllowedPrimary());
      setCustomPrimaryWidth(clamped);
      if (persistKey) writePersistedPrimaryWidth(persistKey, clamped);
    },
    [minMaster, computeMaxAllowedPrimary, persistKey],
  );

  const handleSeparatorPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isResizeEnabled || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault();
    const containerEl = containerRef.current;
    const primaryEl = containerEl?.querySelector<HTMLElement>('[data-orange-pane="primary"]');
    const measuredPrimary = primaryEl?.getBoundingClientRect().width;
    const startW =
      clampedCustomWidth ??
      (measuredPrimary && measuredPrimary > 0 ? Math.round(measuredPrimary) : currentPrimaryPx);
    dragRef.current = { startX: e.clientX, startWidth: startW };
    setIsDragging(true);
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {
      // Ignore synthetic events
    }
  };

  const handleSeparatorPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const next = drag.startWidth + (e.clientX - drag.startX);
    commitPrimaryWidth(next);
  };

  const handleSeparatorPointerEnd = () => {
    if (!dragRef.current) return;
    dragRef.current = null;
    setIsDragging(false);
  };

  const handleSeparatorKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 48 : 16;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      commitPrimaryWidth(currentPrimaryPx - step);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      commitPrimaryWidth(currentPrimaryPx + step);
    } else if (e.key === 'Home') {
      e.preventDefault();
      commitPrimaryWidth(minMaster);
    } else if (e.key === 'End') {
      e.preventDefault();
      commitPrimaryWidth(maxAllowedPrimary);
    }
  };

  const detailInSheet = isSingleCompact && compactDetailMode === 'sheet';
  const showDetailInline = !isSingleCompact || (compactDetailMode === 'inline' && activePane === 'detail');
  const showPrimaryInline = !isCollapsed && (!isSingleCompact || compactDetailMode === 'sheet' || activePane === 'primary');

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
    hingeStyle = { gridColumn: 1, gridRow: 2 };
    if (tabletopOrder === 'primary-top') {
      primaryStyle = { gridColumn: 1, gridRow: 1 };
      detailStyle = { gridColumn: 1, gridRow: 3 };
    } else {
      detailStyle = { gridColumn: 1, gridRow: 1 };
      primaryStyle = { gridColumn: 1, gridRow: 3 };
    }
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
  } else if (isSingleCompact || isCollapsed) {
    rootStyle = {
      gridTemplateColumns: 'minmax(0, 1fr)',
      gridTemplateRows: 'minmax(0, 1fr)',
    };
    primaryStyle = { gridColumn: 1, gridRow: 1 };
    detailStyle = { gridColumn: 1, gridRow: 1 };
  } else {
    const masterTrack =
      clampedCustomWidth !== null
        ? `${clampedCustomWidth}px`
        : defaultPrimaryWidth !== undefined
          ? `${resolvedDefaultMaster}px`
          : `clamp(${minMaster}px, 34%, ${safeMaxMaster}px)`;
    if (isResizeEnabled) {
      rootStyle = {
        gridTemplateColumns: `${masterTrack} ${SEPARATOR_HIT_PX}px minmax(0, 1fr)`,
        gridTemplateRows: 'minmax(0, 1fr)',
      };
      primaryStyle = { gridColumn: 1, gridRow: 1 };
      detailStyle = { gridColumn: 3, gridRow: 1 };
    } else {
      rootStyle = {
        gridTemplateColumns: `${masterTrack} minmax(0, 1fr)`,
        gridTemplateRows: 'minmax(0, 1fr)',
      };
      primaryStyle = { gridColumn: 1, gridRow: 1 };
      detailStyle = { gridColumn: 2, gridRow: 1 };
    }
  }

  return (
    <div
      ref={containerRef}
      style={rootStyle}
      className={cn(
        'relative grid min-w-0 w-full',
        isTabletop && 'flex-1 min-h-0',
        !isTabletop && !isBook && !isSingleCompact && !isCollapsed && !isResizeEnabled && 'gap-3.5',
        isDragging && 'select-none',
        className,
      )}
    >
      <div
        key="primary"
        data-orange-pane="primary"
        style={primaryStyle}
        className={cn(
          'min-w-0',
          isTabletop && 'min-h-0 overflow-y-auto',
          !showPrimaryInline && 'hidden',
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
        key="separator"
        role="separator"
        aria-orientation="vertical"
        aria-label={locale.layout.resizePane}
        aria-valuemin={minMaster}
        aria-valuemax={maxAllowedPrimary}
        aria-valuenow={currentPrimaryPx}
        tabIndex={isResizeEnabled ? 0 : -1}
        onPointerDown={handleSeparatorPointerDown}
        onPointerMove={handleSeparatorPointerMove}
        onPointerUp={handleSeparatorPointerEnd}
        onPointerCancel={handleSeparatorPointerEnd}
        onDoubleClick={() => commitPrimaryWidth(null)}
        onKeyDown={handleSeparatorKeyDown}
        style={isResizeEnabled ? { gridColumn: 2, gridRow: 1 } : undefined}
        className={cn(
          isResizeEnabled
            ? 'group relative flex cursor-col-resize touch-none items-center justify-center focus-visible:outline-none'
            : 'hidden',
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            'h-12 w-[3px] rounded-full transition-colors',
            isDragging
              ? 'bg-[var(--orange-primary)]'
              : 'bg-[var(--orange-divider)] group-hover:bg-[var(--orange-primary)]/70 group-focus-visible:bg-[var(--orange-primary)]',
          )}
        />
      </div>

      {detailInSheet ? (
        <OrangeSheet
          key="detail-sheet"
          open={activePane === 'detail'}
          onOpenChange={(open) => {
            if (!open) setActivePane('primary');
          }}
          title={locale.layout.inspector}
          side="right"
        >
          {detail}
        </OrangeSheet>
      ) : (
        <div
          key="detail"
          data-orange-pane="detail"
          style={detailStyle}
          className={cn(
            'min-w-0',
            isTabletop && 'min-h-0 overflow-y-auto',
            !showDetailInline && 'hidden',
          )}
        >
          {detail}
        </div>
      )}

      {canCollapse && (
        <button
          key="collapse-toggle"
          type="button"
          aria-expanded={!isCollapsed}
          aria-label={isCollapsed ? locale.layout.expandMaster : locale.layout.collapseMaster}
          title={isCollapsed ? locale.layout.expandMaster : locale.layout.collapseMaster}
          onClick={() => setPrimaryCollapsed((prev) => !prev)}
          className="orange-hit-expand orange-press-toolbar absolute left-2 top-2 z-10 flex h-7 w-7 items-center justify-center rounded-full border border-[var(--orange-divider)] bg-[var(--orange-card-surface)]/92 text-[var(--orange-text-secondary)] shadow-xs backdrop-blur-md hover:text-[var(--orange-text-primary)]"
        >
          {isCollapsed ? (
            <PanelLeftOpen className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <PanelLeftClose className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>
      )}
    </div>
  );
}
