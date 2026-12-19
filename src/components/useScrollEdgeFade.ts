import React, { useCallback, useEffect, useState } from 'react';

export interface ScrollEdgeFadeState {
  fadeLeft: boolean;
  fadeRight: boolean;
  style?: React.CSSProperties;
}

/**
 * 监听横向滚动容器的左右溢出状态，返回动态边缘渐隐 `mask-image` 样式。
 */
export function useScrollEdgeFade<T extends HTMLElement>(
  ref: React.RefObject<T | null>,
  deps: readonly unknown[] = [],
  fadeSizePx = 16,
  observeMutations = true,
): ScrollEdgeFadeState {
  const [edges, setEdges] = useState<{ left: boolean; right: boolean }>({
    left: false,
    right: false,
  });

  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    const left = el.scrollLeft > 2;
    const right = maxScroll > 2 && el.scrollLeft < maxScroll - 2;
    setEdges((prev) => (prev.left === left && prev.right === right ? prev : { left, right }));
  }, [ref]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    measure();
    el.addEventListener('scroll', measure, { passive: true });
    let ro: ResizeObserver | undefined;
    let mo: MutationObserver | undefined;
    let rafId: number | null = null;
    const scheduleMeasure = () => {
      if (typeof requestAnimationFrame !== 'function') {
        measure();
        return;
      }
      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        measure();
      });
    };
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(scheduleMeasure);
      ro.observe(el);
    }
    if (observeMutations && typeof MutationObserver !== 'undefined') {
      mo = new MutationObserver(scheduleMeasure);
      mo.observe(el, { childList: true, subtree: true });
    }
    return () => {
      el.removeEventListener('scroll', measure);
      ro?.disconnect();
      mo?.disconnect();
      if (rafId !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(rafId);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [measure, observeMutations, ...deps]);

  let style: React.CSSProperties | undefined;
  if (edges.left && edges.right) {
    const grad = `linear-gradient(to right, transparent, #000 ${fadeSizePx}px, #000 calc(100% - ${fadeSizePx}px), transparent)`;
    style = { WebkitMaskImage: grad, maskImage: grad };
  } else if (edges.left) {
    const grad = `linear-gradient(to right, transparent, #000 ${fadeSizePx}px)`;
    style = { WebkitMaskImage: grad, maskImage: grad };
  } else if (edges.right) {
    const grad = `linear-gradient(to right, #000 calc(100% - ${fadeSizePx}px), transparent)`;
    style = { WebkitMaskImage: grad, maskImage: grad };
  }

  return { fadeLeft: edges.left, fadeRight: edges.right, style };
}
