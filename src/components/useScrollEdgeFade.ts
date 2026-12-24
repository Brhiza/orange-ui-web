import React, { useCallback, useEffect, useState } from 'react';

export interface ScrollEdgeFadeState {
  fadeLeft: boolean;
  fadeRight: boolean;
  style?: React.CSSProperties;
}

function measureHorizontalEdges(el: HTMLElement): { left: boolean; right: boolean } {
  const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
  if (maxScroll <= 2) {
    return { left: false, right: false };
  }
  const isRtl =
    typeof window !== 'undefined' &&
    typeof getComputedStyle === 'function' &&
    getComputedStyle(el).direction === 'rtl';

  let distFromLeft: number;
  let distFromRight: number;
  if (isRtl && el.scrollLeft <= 0) {
    // Standard RTL model: 0 at right edge, -maxScroll at left edge
    distFromRight = Math.abs(el.scrollLeft);
    distFromLeft = maxScroll - distFromRight;
  } else {
    // LTR (and legacy positive RTL): 0 at left edge, +maxScroll at right edge
    distFromLeft = Math.max(0, el.scrollLeft);
    distFromRight = maxScroll - distFromLeft;
  }

  return {
    left: distFromLeft > 2,
    right: distFromRight > 2,
  };
}

/**
 * 监听横向滚动容器的左右溢出状态（兼容 RTL、rAF 节流、子项尺寸与文本变更观察），返回动态边缘渐隐 `mask-image` 样式。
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
    const next = measureHorizontalEdges(el);
    setEdges((prev) => (prev.left === next.left && prev.right === next.right ? prev : next));
  }, [ref]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    measure();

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

    const syncResizeTargets = () => {
      if (!ro) return;
      ro.disconnect();
      ro.observe(el);
      if (el.children) {
        for (const child of Array.from(el.children)) {
          ro.observe(child);
        }
      }
    };

    el.addEventListener('scroll', scheduleMeasure, { passive: true });
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(scheduleMeasure);
      syncResizeTargets();
    }
    if (observeMutations && typeof MutationObserver !== 'undefined') {
      mo = new MutationObserver(() => {
        syncResizeTargets();
        scheduleMeasure();
      });
      mo.observe(el, { childList: true, subtree: true, characterData: true });
    }
    return () => {
      el.removeEventListener('scroll', scheduleMeasure);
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
