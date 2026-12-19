import React, { createContext, useContext, useEffect, useMemo, useState, type RefObject } from 'react';

export type OrangeWidthClass = 'compact' | 'medium' | 'expanded';
export type OrangeHeightClass = 'compact' | 'medium' | 'expanded';
export type OrangeOrientation = 'portrait' | 'landscape';
export type OrangePointerType = 'fine' | 'coarse';
export type OrangeFoldPosture = 'flat' | 'book' | 'tabletop';
export type OrangeHingeOrientation = 'none' | 'vertical' | 'horizontal';
export type OrangeFormFactor = 'phone' | 'fold-inner' | 'desktop' | 'ultrawide';

export interface OrangeViewportSegment {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface OrangeHingeInfo {
  isSeparating: boolean;
  orientation: OrangeHingeOrientation;
  width: number;
  height: number;
  primaryRatio: number;
}

export interface OrangeFoldSimulation {
  width?: number;
  height?: number;
  posture?: OrangeFoldPosture;
  hingeSize?: number;
}

export interface OrangeWindowInfo {
  width: number;
  height: number;
  widthClass: OrangeWidthClass;
  heightClass: OrangeHeightClass;
  orientation: OrangeOrientation;
  pointerType: OrangePointerType;
  formFactor: OrangeFormFactor;
  isFoldInner: boolean;
  isLargeScreen: boolean;
  isExpanded: boolean;
  isCompactHeight: boolean;
  /** 宽 >= 520 且宽 > 高，或精细指针桌面端宽 >= 680 时启用左右分屏；折叠屏与平板竖屏保持上下宽底栏结构 */
  isLandscapeSplit: boolean;
  isWideBottom: boolean;
  isCompactLandscape: boolean;
  /** >= 900px 启用桌面/横屏平板左侧 224px 常驻宽侧栏（避开 Fold6 841dp 内屏） */
  usePermanentSidebar: boolean;
  isUltrawide: boolean;
  useThreePaneLayout: boolean;
  useNavigationRail: boolean;
  useTwoPaneLayout: boolean;
  posture: OrangeFoldPosture;
  hinge: OrangeHingeInfo;
  segments: OrangeViewportSegment[];
  isSimulated: boolean;
}

interface DevicePostureLike extends EventTarget {
  type?: 'continuous' | 'folded';
}

interface ViewportLike {
  segments?: readonly DOMRect[];
}

export function deriveFoldStateFromSegments(
  segments: OrangeViewportSegment[],
  postureHint?: 'continuous' | 'folded',
  width = 841,
  height = 900,
): { posture: OrangeFoldPosture; hinge: OrangeHingeInfo } {
  if (segments.length >= 2) {
    const sorted = [...segments].sort((a, b) => a.left - b.left || a.top - b.top);
    const seg0 = sorted[0];
    const seg1 = sorted[1];

    if (seg0.left + seg0.width <= seg1.left + 1) {
      const hingeWidth = Math.max(0, Math.round(seg1.left - (seg0.left + seg0.width)));
      const primaryRatio = seg0.width / Math.max(1, seg0.width + seg1.width);
      return {
        posture: 'book',
        hinge: {
          isSeparating: true,
          orientation: 'vertical',
          width: hingeWidth,
          height: 0,
          primaryRatio,
        },
      };
    }

    if (seg0.top + seg0.height <= seg1.top + 1) {
      const hingeHeight = Math.max(0, Math.round(seg1.top - (seg0.top + seg0.height)));
      const primaryRatio = seg0.height / Math.max(1, seg0.height + seg1.height);
      return {
        posture: 'tabletop',
        hinge: {
          isSeparating: true,
          orientation: 'horizontal',
          width: 0,
          height: hingeHeight,
          primaryRatio,
        },
      };
    }
  }

  if (postureHint === 'folded') {
    const isBook = width >= height;
    return {
      posture: isBook ? 'book' : 'tabletop',
      hinge: {
        isSeparating: true,
        orientation: isBook ? 'vertical' : 'horizontal',
        width: 0,
        height: 0,
        primaryRatio: 0.5,
      },
    };
  }

  return {
    posture: 'flat',
    hinge: {
      isSeparating: false,
      orientation: 'none',
      width: 0,
      height: 0,
      primaryRatio: 0.4,
    },
  };
}

export interface ClassifyOrangeWindowOptions {
  pointerType?: OrangePointerType;
  posture?: OrangeFoldPosture;
  hinge?: OrangeHingeInfo;
  segments?: OrangeViewportSegment[];
  isSimulated?: boolean;
}

export function classifyOrangeWindow(
  width: number,
  height = 900,
  options?: ClassifyOrangeWindowOptions,
): OrangeWindowInfo {
  const safeW = Math.max(0, width);
  const safeH = Math.max(0, height);
  const pointerType: OrangePointerType = options?.pointerType ?? 'coarse';
  const widthClass: OrangeWidthClass =
    safeW < 600 ? 'compact' : safeW < 840 ? 'medium' : 'expanded';
  const heightClass: OrangeHeightClass =
    safeH < 520 ? 'compact' : safeH < 900 ? 'medium' : 'expanded';
  const orientation: OrangeOrientation = safeW > safeH ? 'landscape' : 'portrait';
  const isCompactHeight = safeH < 520;
  const isLandscapeSplit =
    (safeW >= 520 && safeW > safeH) || (pointerType === 'fine' && safeW >= 680);
  const isWideBottom = !isLandscapeSplit && safeW >= 600;
  const isCompactLandscape = isLandscapeSplit && safeH < 520;
  const formFactor: OrangeFormFactor =
    safeW < 600
      ? 'phone'
      : safeW < 900
        ? 'fold-inner'
        : safeW < 1440
          ? 'desktop'
          : 'ultrawide';
  const posture: OrangeFoldPosture = options?.posture ?? 'flat';
  const hinge: OrangeHingeInfo = options?.hinge ?? {
    isSeparating: posture !== 'flat',
    orientation:
      posture === 'book' ? 'vertical' : posture === 'tabletop' ? 'horizontal' : 'none',
    width: 0,
    height: 0,
    primaryRatio: posture === 'flat' ? 0.4 : 0.5,
  };
  const isLargeScreen = widthClass !== 'compact';
  return {
    width: safeW,
    height: safeH,
    widthClass,
    heightClass,
    orientation,
    pointerType,
    formFactor,
    isFoldInner: safeW >= 600 && safeW < 900,
    isLargeScreen,
    isExpanded: widthClass === 'expanded',
    isCompactHeight,
    isLandscapeSplit,
    isWideBottom,
    isCompactLandscape,
    usePermanentSidebar: safeW >= 900,
    isUltrawide: safeW >= 1440,
    useThreePaneLayout: safeW >= 1440,
    useNavigationRail: isLargeScreen,
    useTwoPaneLayout: safeW >= 600 || posture !== 'flat' || hinge.isSeparating,
    posture,
    hinge,
    segments: options?.segments ?? [],
    isSimulated: options?.isSimulated ?? false,
  };
}

const OrangeFoldSimulationContext = createContext<OrangeFoldSimulation | null>(null);

export interface OrangeFoldSimulationProviderProps {
  simulation: OrangeFoldSimulation | null;
  children: React.ReactNode;
}

export function OrangeFoldSimulationProvider({
  simulation,
  children,
}: OrangeFoldSimulationProviderProps) {
  return React.createElement(
    OrangeFoldSimulationContext.Provider,
    { value: simulation },
    children,
  );
}

export function useOrangeFoldSimulation(): OrangeFoldSimulation | null {
  return useContext(OrangeFoldSimulationContext);
}

function readLiveFoldSnapshot(
  width: number,
  height: number,
): { posture: OrangeFoldPosture; hinge: OrangeHingeInfo; segments: OrangeViewportSegment[] } {
  if (typeof window === 'undefined') {
    return { ...deriveFoldStateFromSegments([], undefined, width, height), segments: [] };
  }

  const nav = navigator as Navigator & { devicePosture?: DevicePostureLike };
  const win = window as Window & { viewport?: ViewportLike };

  const rawSegments = win.viewport?.segments;
  const segments: OrangeViewportSegment[] = Array.isArray(rawSegments)
    ? rawSegments.map((s) => ({ left: s.left, top: s.top, width: s.width, height: s.height }))
    : [];

  let postureHint: 'continuous' | 'folded' | undefined = nav.devicePosture?.type;

  if ((!postureHint || (postureHint === 'continuous' && segments.length < 2)) && typeof window.matchMedia === 'function') {
    if (window.matchMedia('(device-posture: folded)').matches) {
      postureHint = 'folded';
    } else if (window.matchMedia('(horizontal-viewport-segments: 2)').matches) {
      const synthesized: OrangeViewportSegment[] =
        segments.length >= 2
          ? segments
          : [
              { left: 0, top: 0, width: Math.floor(width / 2), height },
              { left: Math.ceil(width / 2), top: 0, width: Math.floor(width / 2), height },
            ];
      return { ...deriveFoldStateFromSegments(synthesized, 'folded', width, height), segments: synthesized };
    } else if (window.matchMedia('(vertical-viewport-segments: 2)').matches) {
      const synthesized: OrangeViewportSegment[] =
        segments.length >= 2
          ? segments
          : [
              { left: 0, top: 0, width, height: Math.floor(height / 2) },
              { left: 0, top: Math.ceil(height / 2), width, height: Math.floor(height / 2) },
            ];
      return { ...deriveFoldStateFromSegments(synthesized, 'folded', width, height), segments: synthesized };
    }
  }

  return { ...deriveFoldStateFromSegments(segments, postureHint, width, height), segments };
}

function buildSimulatedSnapshot(
  sim: OrangeFoldSimulation,
  fallbackW: number,
  fallbackH: number,
): OrangeWindowInfo {
  const width = sim.width ?? fallbackW;
  const height = sim.height ?? fallbackH;
  const posture = sim.posture ?? 'flat';
  const hingeSize = sim.hingeSize ?? 24;

  if (posture === 'book') {
    const paneW = Math.max(120, Math.floor((width - hingeSize) / 2));
    const segments: OrangeViewportSegment[] = [
      { left: 0, top: 0, width: paneW, height },
      { left: paneW + hingeSize, top: 0, width: paneW, height },
    ];
    return classifyOrangeWindow(width, height, {
      posture,
      hinge: {
        isSeparating: true,
        orientation: 'vertical',
        width: hingeSize,
        height: 0,
        primaryRatio: 0.5,
      },
      segments,
      isSimulated: true,
    });
  }

  if (posture === 'tabletop') {
    const paneH = Math.max(120, Math.floor((height - hingeSize) / 2));
    const segments: OrangeViewportSegment[] = [
      { left: 0, top: 0, width, height: paneH },
      { left: 0, top: paneH + hingeSize, width, height: paneH },
    ];
    return classifyOrangeWindow(width, height, {
      posture,
      hinge: {
        isSeparating: true,
        orientation: 'horizontal',
        width: 0,
        height: hingeSize,
        primaryRatio: 0.5,
      },
      segments,
      isSimulated: true,
    });
  }

  return classifyOrangeWindow(width, height, {
    posture: 'flat',
    segments: [{ left: 0, top: 0, width, height }],
    isSimulated: true,
  });
}

function readLivePointerType(): OrangePointerType {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return 'coarse';
  }
  return window.matchMedia('(pointer: fine)').matches ? 'fine' : 'coarse';
}

export function useOrangeWindow(
  overrideWidth?: number,
  containerRef?: RefObject<HTMLElement | null>,
): OrangeWindowInfo {
  const contextSim = useOrangeFoldSimulation();
  const [liveSize, setLiveSize] = useState<{ w: number; h: number }>(() =>
    typeof window !== 'undefined'
      ? { w: window.innerWidth, h: window.innerHeight }
      : { w: 1280, h: 800 },
  );
  const [foldVersion, setFoldVersion] = useState(0);

  useEffect(() => {
    if (contextSim !== null) return;

    const el = containerRef?.current;
    let ro: ResizeObserver | undefined;
    let rafId: number | null = null;
    if (el && overrideWidth === undefined && typeof ResizeObserver !== 'undefined') {
      const applySize = (w: number, h: number) => {
        const nextW = Math.round(w);
        const nextH = Math.round(h);
        setLiveSize((prev) => (prev.w === nextW && prev.h === nextH ? prev : { w: nextW, h: nextH }));
      };
      const rect = el.getBoundingClientRect();
      if (rect.width > 0) {
        applySize(rect.width, rect.height);
      }
      ro = new ResizeObserver((entries) => {
        const entryRect = entries[0]?.contentRect;
        if (!entryRect || entryRect.width <= 0) return;
        if (typeof requestAnimationFrame !== 'function') {
          applySize(entryRect.width, entryRect.height);
          return;
        }
        if (rafId !== null) return;
        const { width, height } = entryRect;
        rafId = requestAnimationFrame(() => {
          rafId = null;
          applySize(width, height);
        });
      });
      ro.observe(el);
    }

    if (typeof window === 'undefined') {
      return () => {
        ro?.disconnect();
        if (rafId !== null && typeof cancelAnimationFrame === 'function') {
          cancelAnimationFrame(rafId);
        }
      };
    }

    const onResize = () => {
      const nextH = window.innerHeight;
      setLiveSize((prev) => {
        const nextW = overrideWidth !== undefined ? prev.w : window.innerWidth;
        return prev.w === nextW && prev.h === nextH ? prev : { w: nextW, h: nextH };
      });
    };
    const onFoldChange = () => setFoldVersion((v) => v + 1);

    const shouldListenWindowResize = overrideWidth !== undefined || !el || !ro;
    if (shouldListenWindowResize) {
      onResize();
      window.addEventListener('resize', onResize, { passive: true });
      window.addEventListener('orientationchange', onResize, { passive: true });
    }

    const nav = navigator as Navigator & { devicePosture?: DevicePostureLike };
    nav.devicePosture?.addEventListener('change', onFoldChange);

    const mediaQueries =
      typeof window.matchMedia === 'function'
        ? [
            window.matchMedia('(horizontal-viewport-segments: 2)'),
            window.matchMedia('(vertical-viewport-segments: 2)'),
            window.matchMedia('(device-posture: folded)'),
            window.matchMedia('(pointer: fine)'),
          ]
        : [];
    for (const mq of mediaQueries) {
      mq.addEventListener('change', onFoldChange);
    }

    return () => {
      ro?.disconnect();
      if (rafId !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(rafId);
      }
      if (shouldListenWindowResize) {
        window.removeEventListener('resize', onResize);
        window.removeEventListener('orientationchange', onResize);
      }
      nav.devicePosture?.removeEventListener('change', onFoldChange);
      for (const mq of mediaQueries) {
        mq.removeEventListener('change', onFoldChange);
      }
    };
  }, [overrideWidth, contextSim, containerRef]);

  return useMemo(() => {
    if (overrideWidth !== undefined) {
      if (contextSim) {
        return buildSimulatedSnapshot({ ...contextSim, width: overrideWidth }, overrideWidth, liveSize.h);
      }
      return classifyOrangeWindow(overrideWidth, liveSize.h, { isSimulated: true });
    }
    if (contextSim) {
      return buildSimulatedSnapshot(contextSim, liveSize.w, liveSize.h);
    }
    const snapshot = readLiveFoldSnapshot(liveSize.w, liveSize.h);
    const pointerType = readLivePointerType();
    return classifyOrangeWindow(liveSize.w, liveSize.h, {
      pointerType,
      posture: snapshot.posture,
      hinge: snapshot.hinge,
      segments: snapshot.segments,
      isSimulated: false,
    });
  }, [overrideWidth, contextSim, liveSize.w, liveSize.h, foldVersion]);
}
