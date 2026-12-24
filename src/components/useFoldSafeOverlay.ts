import { useMemo, useState, useEffect, useLayoutEffect, type CSSProperties, type RefObject } from 'react';
import {
  useOrangeFoldSimulationViewport,
  useOrangeWindow,
  type OrangeWindowInfo,
} from '../theme/useOrangeWindow.js';
import { useOptionalOrangeTheme, type OrangeRailSide } from '../theme/OrangeThemeProvider.js';

export type OrangeHingeStrategy =
  | 'auto'
  | 'follow-hand'
  | 'start-segment'
  | 'end-segment'
  | 'span';

export interface OrangeAnchorPoint {
  x: number;
  y: number;
}

export interface ResolveFoldOverlayOptions {
  strategy?: OrangeHingeStrategy;
  railSide?: OrangeRailSide;
  anchorPoint?: OrangeAnchorPoint | null;
}

export interface OrangeFoldOverlayLayout {
  constrained: boolean;
  targetSegment: 'full' | 'start' | 'end';
  insetTop: number;
  insetRight: number;
  insetBottom: number;
  insetLeft: number;
  availWidth: number;
  availHeight: number;
  style: CSSProperties;
}

const FULL_LAYOUT: Omit<OrangeFoldOverlayLayout, 'availWidth' | 'availHeight'> = {
  constrained: false,
  targetSegment: 'full',
  insetTop: 0,
  insetRight: 0,
  insetBottom: 0,
  insetLeft: 0,
  style: {},
};

function buildOverlayCssVars(
  insetTop: number,
  insetRight: number,
  insetBottom: number,
  insetLeft: number,
  availWidth: number,
  availHeight: number,
): CSSProperties {
  return {
    '--orange-overlay-inset-top': `${Math.max(0, Math.round(insetTop))}px`,
    '--orange-overlay-inset-right': `${Math.max(0, Math.round(insetRight))}px`,
    '--orange-overlay-inset-bottom': `${Math.max(0, Math.round(insetBottom))}px`,
    '--orange-overlay-inset-left': `${Math.max(0, Math.round(insetLeft))}px`,
    '--orange-overlay-avail-w': `${Math.max(120, Math.round(availWidth))}px`,
    '--orange-overlay-avail-h': `${Math.max(120, Math.round(availHeight))}px`,
  } as CSSProperties;
}

/**
 * Pure calculator mapping foldable posture/segments/anchor point to safe overlay viewport bounds.
 * Flat screens stay completely unconstrained under `'auto'` (never pushes flat dialogs to one half).
 */
export function resolveFoldOverlayLayout(
  win: OrangeWindowInfo,
  options?: ResolveFoldOverlayOptions,
): OrangeFoldOverlayLayout {
  const strategy: OrangeHingeStrategy = options?.strategy ?? 'auto';
  const railSide: OrangeRailSide = options?.railSide ?? 'end';
  const anchorPoint = options?.anchorPoint ?? null;
  const fullW = Math.max(1, win.width);
  const fullH = Math.max(1, win.height);

  if (strategy === 'span') {
    return { ...FULL_LAYOUT, availWidth: fullW, availHeight: fullH };
  }

  // Flat inner/outer/desktop screens: leave 'auto' untouched; only follow hand when explicitly requested
  if (!win.hinge.isSeparating) {
    if (strategy === 'follow-hand' && win.isFoldInner) {
      const sideWidth = Math.min(460, Math.round(fullW * 0.56));
      const useEnd = railSide === 'end';
      const insetLeft = useEnd ? fullW - sideWidth : 0;
      const insetRight = useEnd ? 0 : fullW - sideWidth;
      return {
        constrained: true,
        targetSegment: useEnd ? 'end' : 'start',
        insetTop: 0,
        insetRight,
        insetBottom: 0,
        insetLeft,
        availWidth: sideWidth,
        availHeight: fullH,
        style: buildOverlayCssVars(0, insetRight, 0, insetLeft, sideWidth, fullH),
      };
    }
    return { ...FULL_LAYOUT, availWidth: fullW, availHeight: fullH };
  }

  const seg0 = win.segments[0];
  const seg1 = win.segments[1];

  if (win.posture === 'book') {
    const hingeW = win.hinge.width;
    const defaultStartEnd =
      strategy === 'start-segment'
        ? 'start'
        : strategy === 'end-segment'
          ? 'end'
          : anchorPoint
            ? anchorPoint.x < fullW / 2
              ? 'start'
              : 'end'
            : railSide === 'start'
              ? 'start'
              : 'end';

    if (seg0 && seg1 && seg1.left >= seg0.left + seg0.width - 1) {
      const target = defaultStartEnd === 'start' ? seg0 : seg1;
      const insetLeft = target.left;
      const insetRight = Math.max(0, fullW - (target.left + target.width));
      return {
        constrained: true,
        targetSegment: defaultStartEnd,
        insetTop: 0,
        insetRight,
        insetBottom: 0,
        insetLeft,
        availWidth: target.width,
        availHeight: fullH,
        style: buildOverlayCssVars(0, insetRight, 0, insetLeft, target.width, fullH),
      };
    }

    const leftW = Math.max(120, Math.floor((fullW - hingeW) * win.hinge.primaryRatio));
    const rightStart = leftW + hingeW;
    const rightW = Math.max(120, fullW - rightStart);
    const useStart = defaultStartEnd === 'start';
    const insetLeft = useStart ? 0 : rightStart;
    const insetRight = useStart ? Math.max(0, fullW - leftW) : 0;
    const availW = useStart ? leftW : rightW;
    return {
      constrained: true,
      targetSegment: defaultStartEnd,
      insetTop: 0,
      insetRight,
      insetBottom: 0,
      insetLeft,
      availWidth: availW,
      availHeight: fullH,
      style: buildOverlayCssVars(0, insetRight, 0, insetLeft, availW, fullH),
    };
  }

  // Tabletop posture: keep upper display segment unobstructed unless explicitly pinned to start-segment
  const useTop = strategy === 'start-segment';
  const hingeH = win.hinge.height;

  if (seg0 && seg1 && seg1.top >= seg0.top + seg0.height - 1) {
    const target = useTop ? seg0 : seg1;
    const insetTop = target.top;
    const insetBottom = Math.max(0, fullH - (target.top + target.height));
    return {
      constrained: true,
      targetSegment: useTop ? 'start' : 'end',
      insetTop,
      insetRight: 0,
      insetBottom,
      insetLeft: 0,
      availWidth: fullW,
      availHeight: target.height,
      style: buildOverlayCssVars(insetTop, 0, insetBottom, 0, fullW, target.height),
    };
  }

  const topH = Math.max(120, Math.floor((fullH - hingeH) * win.hinge.primaryRatio));
  const bottomStart = topH + hingeH;
  const bottomH = Math.max(120, fullH - bottomStart);
  const insetTop = useTop ? 0 : bottomStart;
  const insetBottom = useTop ? Math.max(0, fullH - topH) : 0;
  const availH = useTop ? topH : bottomH;
  return {
    constrained: true,
    targetSegment: useTop ? 'start' : 'end',
    insetTop,
    insetRight: 0,
    insetBottom,
    insetLeft: 0,
    availWidth: fullW,
    availHeight: availH,
    style: buildOverlayCssVars(insetTop, 0, insetBottom, 0, fullW, availH),
  };
}

export interface UseFoldSafeOverlayOptions {
  strategy?: OrangeHingeStrategy;
  anchorPoint?: OrangeAnchorPoint | null;
  enabled?: boolean;
}

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

interface ViewportRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

function readViewportRect(el: HTMLElement | null | undefined): ViewportRect | null {
  if (!el || typeof el.getBoundingClientRect !== 'function') return null;
  const r = el.getBoundingClientRect();
  if (r.width <= 0 || r.height <= 0) return null;
  return { left: r.left, top: r.top, width: r.width, height: r.height };
}

function areRectsEqual(a: ViewportRect | null, b: ViewportRect | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    Math.round(a.left) === Math.round(b.left) &&
    Math.round(a.top) === Math.round(b.top) &&
    Math.round(a.width) === Math.round(b.width) &&
    Math.round(a.height) === Math.round(b.height)
  );
}

function toSimulatedAnchor(
  anchor: OrangeAnchorPoint | null,
  win: OrangeWindowInfo,
  frameRect: ViewportRect | null,
): OrangeAnchorPoint | null {
  if (!anchor) return null;
  if (!win.isSimulated || !frameRect) return anchor;
  const scaleX = frameRect.width / Math.max(1, win.width);
  const scaleY = frameRect.height / Math.max(1, win.height);
  return {
    x: (anchor.x - frameRect.left) / Math.max(0.01, scaleX),
    y: (anchor.y - frameRect.top) / Math.max(0.01, scaleY),
  };
}

function projectOverlayToViewport(
  layout: OrangeFoldOverlayLayout,
  win: OrangeWindowInfo,
  frameRect: ViewportRect | null,
): OrangeFoldOverlayLayout {
  if (!layout.constrained || !win.isSimulated || !frameRect || typeof window === 'undefined') {
    return layout;
  }
  const realW = Math.max(1, window.innerWidth);
  const realH = Math.max(1, window.innerHeight);
  const scaleX = frameRect.width / Math.max(1, win.width);
  const scaleY = frameRect.height / Math.max(1, win.height);
  const segLeft = layout.insetLeft;
  const segTop = layout.insetTop;
  const segRight = win.width - layout.insetRight;
  const segBottom = win.height - layout.insetBottom;
  const clampedLeft = Math.max(0, Math.min(realW, frameRect.left + segLeft * scaleX));
  const clampedTop = Math.max(0, Math.min(realH, frameRect.top + segTop * scaleY));
  const clampedRight = Math.max(clampedLeft, Math.min(realW, frameRect.left + segRight * scaleX));
  const clampedBottom = Math.max(clampedTop, Math.min(realH, frameRect.top + segBottom * scaleY));
  const insetLeft = Math.round(clampedLeft);
  const insetTop = Math.round(clampedTop);
  const insetRight = Math.max(0, Math.round(realW - clampedRight));
  const insetBottom = Math.max(0, Math.round(realH - clampedBottom));
  const availWidth = Math.max(120, Math.round(clampedRight - clampedLeft));
  const availHeight = Math.max(120, Math.round(clampedBottom - clampedTop));
  return {
    constrained: true,
    targetSegment: layout.targetSegment,
    insetTop,
    insetRight,
    insetBottom,
    insetLeft,
    availWidth,
    availHeight,
    style: buildOverlayCssVars(insetTop, insetRight, insetBottom, insetLeft, availWidth, availHeight),
  };
}

export function useFoldSafeOverlay(options?: UseFoldSafeOverlayOptions): OrangeFoldOverlayLayout {
  const win = useOrangeWindow();
  const simViewportRef = useOrangeFoldSimulationViewport();
  const theme = useOptionalOrangeTheme();
  const strategy = options?.strategy ?? 'auto';
  const enabled = options?.enabled ?? true;
  const anchorX = options?.anchorPoint?.x;
  const anchorY = options?.anchorPoint?.y;
  const railSide = theme?.railSide ?? 'end';
  const [frameRect, setFrameRect] = useState<ViewportRect | null>(null);

  const shouldProject =
    enabled && win.isSimulated && strategy !== 'span' && simViewportRef !== null;

  useIsomorphicLayoutEffect(() => {
    if (!shouldProject || !simViewportRef) {
      setFrameRect((prev) => (prev === null ? prev : null));
      return;
    }
    const update = () => {
      const next = readViewportRect(simViewportRef.current);
      setFrameRect((prev) => (areRectsEqual(prev, next) ? prev : next));
    };
    update();
    if (typeof window === 'undefined') return;
    window.addEventListener('resize', update, { passive: true });
    window.addEventListener('scroll', update, { passive: true, capture: true });
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [shouldProject, simViewportRef, win.width, win.height, win.posture]);

  // Parent ref attaches after child layout effects on same-commit mount; re-read once post-commit
  useEffect(() => {
    if (!shouldProject || !simViewportRef) return;
    const next = readViewportRect(simViewportRef.current);
    setFrameRect((prev) => (areRectsEqual(prev, next) ? prev : next));
  }, [shouldProject, simViewportRef, win.width, win.height, win.posture]);

  return useMemo(() => {
    if (!enabled) {
      return { ...FULL_LAYOUT, availWidth: win.width, availHeight: win.height };
    }
    const rawAnchor =
      anchorX !== undefined && anchorY !== undefined ? { x: anchorX, y: anchorY } : null;
    const activeFrame = shouldProject ? frameRect : null;
    const anchor = toSimulatedAnchor(rawAnchor, win, activeFrame);
    const layout = resolveFoldOverlayLayout(win, { strategy, railSide, anchorPoint: anchor });
    return shouldProject ? projectOverlayToViewport(layout, win, activeFrame) : layout;
  }, [enabled, win, strategy, railSide, anchorX, anchorY, shouldProject, frameRect]);
}

export type OrangeCollisionPadding =
  | number
  | { top: number; right: number; bottom: number; left: number };

/**
 * Returns dynamic Radix Popper `collisionPadding` so popovers/menus stay within the trigger's physical fold segment.
 * On flat screens returns constant `12` with zero layout reads.
 */
export function useFoldCollisionPadding(
  triggerRef: RefObject<HTMLElement | null>,
  open: boolean,
  strategy: OrangeHingeStrategy = 'auto',
  basePadding = 12,
  explicitAnchorPoint?: OrangeAnchorPoint | null,
): OrangeCollisionPadding {
  const win = useOrangeWindow();
  const simViewportRef = useOrangeFoldSimulationViewport();
  const theme = useOptionalOrangeTheme();
  const explicitX = explicitAnchorPoint?.x;
  const explicitY = explicitAnchorPoint?.y;
  const [measuredAnchor, setMeasuredAnchor] = useState<OrangeAnchorPoint | null>(null);
  const [frameRect, setFrameRect] = useState<ViewportRect | null>(null);

  const shouldMeasure = open && win.hinge.isSeparating && strategy !== 'span';

  const measureCollisionAnchor = () => {
    if (!shouldMeasure) {
      return;
    }
    const nextFrame =
      win.isSimulated && simViewportRef ? readViewportRect(simViewportRef.current) : null;
    setFrameRect((prev) => (areRectsEqual(prev, nextFrame) ? prev : nextFrame));

    if (explicitX !== undefined && explicitY !== undefined) {
      return;
    }
    const elRect = readViewportRect(triggerRef.current);
    const nextAnchor = elRect
      ? { x: elRect.left + elRect.width / 2, y: elRect.top + elRect.height / 2 }
      : nextFrame
        ? { x: nextFrame.left + nextFrame.width / 2, y: nextFrame.top + nextFrame.height / 2 }
        : null;
    if (nextAnchor) {
      setMeasuredAnchor((prev) =>
        prev &&
        Math.round(prev.x) === Math.round(nextAnchor.x) &&
        Math.round(prev.y) === Math.round(nextAnchor.y)
          ? prev
          : nextAnchor,
      );
    }
  };

  useIsomorphicLayoutEffect(measureCollisionAnchor, [
    shouldMeasure,
    win.isSimulated,
    win.posture,
    win.width,
    win.height,
    simViewportRef,
    explicitX,
    explicitY,
    triggerRef,
  ]);

  // Parent ref attaches after child layout effects on same-commit mount; re-read once post-commit
  useEffect(measureCollisionAnchor, [
    shouldMeasure,
    win.isSimulated,
    win.posture,
    win.width,
    win.height,
    simViewportRef,
    explicitX,
    explicitY,
    triggerRef,
  ]);

  return useMemo(() => {
    if (!win.hinge.isSeparating || strategy === 'span') {
      return basePadding;
    }
    const rawAnchor =
      explicitX !== undefined && explicitY !== undefined
        ? { x: explicitX, y: explicitY }
        : measuredAnchor;
    const activeFrame = win.isSimulated && simViewportRef ? frameRect : null;
    const simAnchor = toSimulatedAnchor(rawAnchor, win, activeFrame);
    const effectiveStrategy =
      strategy === 'auto' && win.posture === 'tabletop' && simAnchor
        ? simAnchor.y < win.height / 2
          ? 'start-segment'
          : 'end-segment'
        : strategy;
    const baseLayout = resolveFoldOverlayLayout(win, {
      strategy: effectiveStrategy,
      railSide: theme?.railSide ?? 'end',
      anchorPoint: simAnchor,
    });
    const layout = projectOverlayToViewport(baseLayout, win, activeFrame);
    if (!layout.constrained) return basePadding;
    return {
      top: Math.max(basePadding, layout.insetTop + basePadding),
      right: Math.max(basePadding, layout.insetRight + basePadding),
      bottom: Math.max(basePadding, layout.insetBottom + basePadding),
      left: Math.max(basePadding, layout.insetLeft + basePadding),
    };
  }, [
    win,
    strategy,
    theme?.railSide,
    explicitX,
    explicitY,
    measuredAnchor,
    simViewportRef,
    frameRect,
    basePadding,
  ]);
}
