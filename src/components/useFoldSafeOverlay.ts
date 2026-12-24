import { useMemo, useState, useEffect, type CSSProperties, type RefObject } from 'react';
import {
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

export function useFoldSafeOverlay(options?: UseFoldSafeOverlayOptions): OrangeFoldOverlayLayout {
  const win = useOrangeWindow();
  const theme = useOptionalOrangeTheme();
  const strategy = options?.strategy ?? 'auto';
  const enabled = options?.enabled ?? true;
  const anchorX = options?.anchorPoint?.x;
  const anchorY = options?.anchorPoint?.y;
  const railSide = theme?.railSide ?? 'end';

  return useMemo(() => {
    if (!enabled) {
      return { ...FULL_LAYOUT, availWidth: win.width, availHeight: win.height };
    }
    const anchor =
      anchorX !== undefined && anchorY !== undefined ? { x: anchorX, y: anchorY } : null;
    return resolveFoldOverlayLayout(win, { strategy, railSide, anchorPoint: anchor });
  }, [enabled, win, strategy, railSide, anchorX, anchorY]);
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
): OrangeCollisionPadding {
  const win = useOrangeWindow();
  const theme = useOptionalOrangeTheme();
  const [anchor, setAnchor] = useState<OrangeAnchorPoint | null>(null);

  useEffect(() => {
    if (!open || !win.hinge.isSeparating || strategy === 'span') {
      return;
    }
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setAnchor({
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    });
  }, [open, win.hinge.isSeparating, win.posture, win.width, win.height, strategy, triggerRef]);

  return useMemo(() => {
    if (!win.hinge.isSeparating || strategy === 'span') {
      return basePadding;
    }
    const effectiveStrategy =
      strategy === 'auto' && win.posture === 'tabletop' && anchor
        ? anchor.y < win.height / 2
          ? 'start-segment'
          : 'end-segment'
        : strategy;
    const layout = resolveFoldOverlayLayout(win, {
      strategy: effectiveStrategy,
      railSide: theme?.railSide ?? 'end',
      anchorPoint: anchor,
    });
    if (!layout.constrained) return basePadding;
    return {
      top: Math.max(basePadding, layout.insetTop + basePadding),
      right: Math.max(basePadding, layout.insetRight + basePadding),
      bottom: Math.max(basePadding, layout.insetBottom + basePadding),
      left: Math.max(basePadding, layout.insetLeft + basePadding),
    };
  }, [win, strategy, theme?.railSide, anchor, basePadding]);
}
