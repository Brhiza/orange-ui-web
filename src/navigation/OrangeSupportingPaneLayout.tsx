import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { cn } from '../components/cn.js';
import { OrangeSheet } from '../components/OrangeDialog.js';
import { useOrangeLocale } from '../theme/OrangeLocaleContext.js';
import { useOrangeWindow } from '../theme/useOrangeWindow.js';
import { useOrangeRailMinimizeRequest } from './OrangeAdaptiveScaffold.js';

export type OrangeSupportingPaneMode = 'side-by-side' | 'side-sheet' | 'bottom-sheet';

export function resolveSupportingPaneMode(
  availableWidth: number,
  isCompactHeight: boolean,
  minMainWidth = 420,
  supportingWidth = 320,
  dividerWidth = 1,
): OrangeSupportingPaneMode {
  if (isCompactHeight) return 'bottom-sheet';
  const required = Math.max(0, minMainWidth) + Math.max(0, supportingWidth) + Math.max(0, dividerWidth);
  if (availableWidth >= required) return 'side-by-side';
  if (availableWidth >= 600) return 'side-sheet';
  return 'bottom-sheet';
}

export interface OrangeSupportingPaneLayoutProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  main: React.ReactNode;
  supporting: React.ReactNode;
  supportingTitle?: React.ReactNode;
  supportingWidth?: number;
  minMainWidth?: number;
  supportingHeaderTrailing?: React.ReactNode;
  simulatedWidth?: number;
  className?: string;
}

/**
 * 自适应主内容 + 辅助面板骨架（1:1 对齐 Android `OrangeSupportingPaneLayout`）：
 * - 足够宽且非矮屏：`side-by-side` 并排停靠，并在 Fold6 展开内屏自动请求收起 Duo 侧边胶囊；
 * - 展开折叠屏但不足以并排（`>= 600px`）：`side-sheet` 右侧抽屉；
 * - 窄屏或矮屏横屏：`bottom-sheet` 底部抽屉。
 */
export function OrangeSupportingPaneLayout({
  open,
  onOpenChange,
  main,
  supporting,
  supportingTitle,
  supportingWidth = 320,
  minMainWidth = 420,
  supportingHeaderTrailing,
  simulatedWidth,
  className,
}: OrangeSupportingPaneLayoutProps) {
  const locale = useOrangeLocale();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const win = useOrangeWindow(simulatedWidth, rootRef);
  const [measuredWidth, setMeasuredWidth] = useState<number | null>(null);

  useEffect(() => {
    if (win.isSimulated) {
      setMeasuredWidth(null);
      return;
    }
    const el = rootRef.current;
    if (!el) return;
    const measure = () => {
      const w = Math.round(el.getBoundingClientRect().width);
      if (w > 0) setMeasuredWidth((prev) => (prev === w ? prev : w));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [win.isSimulated]);

  const effectiveWidth = win.isSimulated ? win.width : (measuredWidth ?? win.width);
  const isCompactHeight = win.height < 480;
  const safeSupportingWidth = Math.max(0, Math.round(supportingWidth));
  const mode = resolveSupportingPaneMode(
    effectiveWidth,
    isCompactHeight,
    minMainWidth,
    safeSupportingWidth,
    1,
  );
  const isSideBySideOpen = open && mode === 'side-by-side';
  const shouldMinimizeRail = isSideBySideOpen && !win.usePermanentSidebar;
  useOrangeRailMinimizeRequest(shouldMinimizeRail);

  return (
    <div
      ref={rootRef}
      data-orange-supporting-mode={mode}
      className={cn('relative flex h-full min-h-0 w-full min-w-0', className)}
    >
      <div className="min-h-0 min-w-0 flex-1">{main}</div>

      {isSideBySideOpen && (
        <aside
          data-orange-supporting-pane="side-by-side"
          style={{ width: `${safeSupportingWidth}px` }}
          className="flex min-h-0 shrink-0 flex-col border-l border-[var(--orange-divider)] bg-[var(--orange-sheet-surface)]"
        >
          <div className="flex items-center justify-between gap-2 border-b border-[var(--orange-divider)] px-4 py-2.5">
            <div className="min-w-0 flex-1 truncate text-[16px] font-semibold text-[var(--orange-text-primary)]">
              {supportingTitle}
            </div>
            {supportingHeaderTrailing}
            <button
              type="button"
              aria-label={locale.common.close}
              onClick={() => onOpenChange(false)}
              className="orange-press-button inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--orange-text-secondary)] hover:bg-[var(--orange-button-gray-fill)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-3.5">{supporting}</div>
        </aside>
      )}

      <OrangeSheet
        open={open && mode !== 'side-by-side'}
        onOpenChange={onOpenChange}
        title={supportingTitle}
        side={mode === 'side-sheet' ? 'right' : 'bottom'}
        style={{ '--orange-sheet-w': `${safeSupportingWidth}px` } as React.CSSProperties}
      >
        {supportingHeaderTrailing && <div className="mb-2 flex justify-end">{supportingHeaderTrailing}</div>}
        {supporting}
      </OrangeSheet>
    </div>
  );
}
