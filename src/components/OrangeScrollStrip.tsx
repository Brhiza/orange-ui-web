import React, { useCallback, useEffect, useRef } from 'react';
import { cn } from './cn.js';
import { useScrollEdgeFade } from './useScrollEdgeFade.js';

export interface OrangeScrollStripProps extends React.HTMLAttributes<HTMLDivElement> {
  fadeSizePx?: number;
  observeMutations?: boolean;
}

/**
 * 横向无滚动条胶囊/缩略图条容器（内置首尾动态渐隐、`MutationObserver` 与桌面垂直滚轮横向映射）。
 */
export const OrangeScrollStrip = /*#__PURE__*/ React.forwardRef<
  HTMLDivElement,
  OrangeScrollStripProps
>(
  (
    {
      fadeSizePx = 18,
      observeMutations = true,
      className,
      style,
      children,
      ...props
    },
    forwardedRef,
  ) => {
    const innerRef = useRef<HTMLDivElement | null>(null);
    const setRef = useCallback(
      (node: HTMLDivElement | null) => {
        innerRef.current = node;
        if (typeof forwardedRef === 'function') forwardedRef(node);
        else if (forwardedRef) forwardedRef.current = node;
      },
      [forwardedRef],
    );

    const fade = useScrollEdgeFade(innerRef, [], fadeSizePx, observeMutations);

    useEffect(() => {
      const el = innerRef.current;
      if (!el) return;
      const handleWheel = (e: WheelEvent) => {
        if (e.defaultPrevented || e.shiftKey || e.ctrlKey || e.metaKey) return;
        if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
        const maxScroll = el.scrollWidth - el.clientWidth;
        if (maxScroll <= 1) return;

        const delta =
          e.deltaMode === 1
            ? e.deltaY * 16
            : e.deltaMode === 2
              ? e.deltaY * el.clientWidth
              : e.deltaY;
        if (delta === 0) return;

        const isRtl =
          typeof window !== 'undefined' &&
          typeof getComputedStyle === 'function' &&
          getComputedStyle(el).direction === 'rtl';
        const prev = el.scrollLeft;
        const next =
          isRtl && prev <= 0
            ? Math.max(-maxScroll, Math.min(0, prev - delta))
            : Math.max(0, Math.min(maxScroll, prev + delta));

        if (Math.abs(next - prev) > 0.1) {
          e.preventDefault();
          el.scrollLeft = next;
        }
      };

      el.addEventListener('wheel', handleWheel, { passive: false });
      return () => {
        el.removeEventListener('wheel', handleWheel);
      };
    }, []);

    return (
      <div
        ref={setRef}
        style={fade.style ? { ...fade.style, ...style } : style}
        className={cn(
          'orange-no-scrollbar flex items-center overflow-x-auto overscroll-x-contain',
          className,
        )}
        {...props}
      >
        {children}
      </div>
    );
  },
);
OrangeScrollStrip.displayName = 'OrangeScrollStrip';
