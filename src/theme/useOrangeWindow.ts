import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type RefObject,
} from 'react';

export type OrangeWidthClass = 'compact' | 'medium' | 'expanded';
export type OrangeHeightClass = 'compact' | 'medium' | 'expanded';
export type OrangeOrientation = 'portrait' | 'landscape';
export type OrangePointerType = 'fine' | 'coarse';
export type OrangeFoldPosture = 'flat' | 'book' | 'tabletop';
export type OrangeHingeOrientation = 'none' | 'vertical' | 'horizontal';
export type OrangeFormFactor = 'phone' | 'fold-inner' | 'desktop' | 'ultrawide';
export type OrangeRecommendedLayout =
  | 'single'
  | 'wide-single'
  | 'split'
  | 'book'
  | 'tabletop'
  | 'three-pane';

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
  /** 是否存在真正阻隔内容的物理折痕（区别于 841px 无折痕平展方屏） */
  hasSeparatingHinge: boolean;
  /** 是否为近似方形的折叠内屏展开态（剥离手机横屏 844×390） */
  isSquareFoldInner: boolean;
  /** 根据宽度、高宽比与折痕姿态给出的克制推荐布局 */
  recommendedLayout: OrangeRecommendedLayout;
  /**
   * @deprecated 历史兼容字段，请改用 `recommendedLayout` 或 `hasSeparatingHinge`。
   */
  isLandscapeSplit: boolean;
  /**
   * @deprecated 历史兼容字段，请改用 `formFactor === 'fold-inner'`。
   */
  isWideBottom: boolean;
  /**
   * @deprecated 历史兼容字段，请改用 `isCompactHeight && orientation === 'landscape'`。
   */
  isCompactLandscape: boolean;
  /** >= 900px 启用桌面/横屏平板左侧 224px 常驻宽侧栏（避开 Fold6 841dp 内屏） */
  usePermanentSidebar: boolean;
  isUltrawide: boolean;
  useThreePaneLayout: boolean;
  /**
   * @deprecated 与 `usePermanentSidebar` 语义重叠，请改用 `formFactor === 'fold-inner'` 或 `usePermanentSidebar`。
   */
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
  orientationHint?: 'portrait' | 'landscape',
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
    // On inner-folding square screens (e.g. Fold 6 841×900 portrait), screen orientation tells book vs tabletop accurately
    const isBook =
      orientationHint !== undefined
        ? orientationHint === 'portrait'
        : width >= height;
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
  const ratio = safeH > 0 ? safeW / safeH : 1;
  const hasSeparatingHinge = hinge.isSeparating;
  const isFoldInner = safeW >= 600 && safeW < 900;
  const isSquareFoldInner = isFoldInner && !isCompactHeight && ratio >= 0.72 && ratio <= 1.35;
  const recommendedLayout: OrangeRecommendedLayout =
    posture === 'book'
      ? 'book'
      : posture === 'tabletop'
        ? 'tabletop'
        : safeW >= 1440
          ? 'three-pane'
          : safeW >= 840
            ? 'split'
            : safeW >= 600
              ? 'wide-single'
              : 'single';
  return {
    width: safeW,
    height: safeH,
    widthClass,
    heightClass,
    orientation,
    pointerType,
    formFactor,
    isFoldInner,
    isLargeScreen,
    isExpanded: widthClass === 'expanded',
    isCompactHeight,
    hasSeparatingHinge,
    isSquareFoldInner,
    recommendedLayout,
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
const OrangeFoldSimulationViewportContext =
  createContext<RefObject<HTMLElement | null> | null>(null);

export interface OrangeFoldSimulationProviderProps {
  simulation: OrangeFoldSimulation | null;
  viewportRef?: RefObject<HTMLElement | null>;
  children: React.ReactNode;
}

export function OrangeFoldSimulationProvider({
  simulation,
  viewportRef,
  children,
}: OrangeFoldSimulationProviderProps) {
  return React.createElement(
    OrangeFoldSimulationContext.Provider,
    { value: simulation },
    React.createElement(
      OrangeFoldSimulationViewportContext.Provider,
      { value: viewportRef ?? null },
      children,
    ),
  );
}

export function useOrangeFoldSimulation(): OrangeFoldSimulation | null {
  return useContext(OrangeFoldSimulationContext);
}

export function useOrangeFoldSimulationViewport(): RefObject<HTMLElement | null> | null {
  return useContext(OrangeFoldSimulationViewportContext);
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
  const screenOrientationType =
    typeof screen !== 'undefined' ? screen.orientation?.type : undefined;
  const innerOrientationHint: 'portrait' | 'landscape' | undefined =
    width >= 600 && screenOrientationType
      ? screenOrientationType.startsWith('portrait')
        ? 'portrait'
        : screenOrientationType.startsWith('landscape')
          ? 'landscape'
          : undefined
      : undefined;

  if (segments.length < 2 && typeof window.matchMedia === 'function') {
    if (postureHint !== 'folded' && window.matchMedia('(device-posture: folded)').matches) {
      postureHint = 'folded';
    }
    if (window.matchMedia('(horizontal-viewport-segments: 2)').matches) {
      const synthesized: OrangeViewportSegment[] = [
        { left: 0, top: 0, width: Math.floor(width / 2), height },
        { left: Math.ceil(width / 2), top: 0, width: Math.floor(width / 2), height },
      ];
      return {
        ...deriveFoldStateFromSegments(synthesized, 'folded', width, height, innerOrientationHint),
        segments: synthesized,
      };
    }
    if (window.matchMedia('(vertical-viewport-segments: 2)').matches) {
      const synthesized: OrangeViewportSegment[] = [
        { left: 0, top: 0, width, height: Math.floor(height / 2) },
        { left: 0, top: Math.ceil(height / 2), width, height: Math.floor(height / 2) },
      ];
      return {
        ...deriveFoldStateFromSegments(synthesized, 'folded', width, height, innerOrientationHint),
        segments: synthesized,
      };
    }
  }

  return {
    ...deriveFoldStateFromSegments(segments, postureHint, width, height, innerOrientationHint),
    segments,
  };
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
      pointerType: width >= 900 ? 'fine' : 'coarse',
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
      pointerType: width >= 900 ? 'fine' : 'coarse',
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
    pointerType: width >= 900 ? 'fine' : 'coarse',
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

interface LiveWindowStoreSnapshot {
  width: number;
  height: number;
  pointerType: OrangePointerType;
  posture: OrangeFoldPosture;
  hinge: OrangeHingeInfo;
  segments: OrangeViewportSegment[];
}

const SERVER_WINDOW_SNAPSHOT: LiveWindowStoreSnapshot = {
  width: 1280,
  height: 800,
  pointerType: 'coarse',
  posture: 'flat',
  hinge: {
    isSeparating: false,
    orientation: 'none',
    width: 0,
    height: 0,
    primaryRatio: 0.4,
  },
  segments: [],
};

function areSegmentsEqual(a: OrangeViewportSegment[], b: OrangeViewportSegment[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (
      a[i].left !== b[i].left ||
      a[i].top !== b[i].top ||
      a[i].width !== b[i].width ||
      a[i].height !== b[i].height
    ) {
      return false;
    }
  }
  return true;
}

function areSnapshotsEqual(a: LiveWindowStoreSnapshot, b: LiveWindowStoreSnapshot): boolean {
  return (
    a.width === b.width &&
    a.height === b.height &&
    a.pointerType === b.pointerType &&
    a.posture === b.posture &&
    a.hinge.isSeparating === b.hinge.isSeparating &&
    a.hinge.orientation === b.hinge.orientation &&
    a.hinge.width === b.hinge.width &&
    a.hinge.height === b.hinge.height &&
    a.hinge.primaryRatio === b.hinge.primaryRatio &&
    areSegmentsEqual(a.segments, b.segments)
  );
}

function readLiveWindowSnapshot(): LiveWindowStoreSnapshot {
  if (typeof window === 'undefined') {
    return SERVER_WINDOW_SNAPSHOT;
  }
  const width = window.innerWidth;
  const height = window.innerHeight;
  const fold = readLiveFoldSnapshot(width, height);
  return {
    width,
    height,
    pointerType: readLivePointerType(),
    posture: fold.posture,
    hinge: fold.hinge,
    segments: fold.segments,
  };
}

const storeListeners = new Set<() => void>();
let cachedSnapshot: LiveWindowStoreSnapshot | null = null;
let storeRafId: number | null = null;
let detachStoreListeners: (() => void) | null = null;

function commitStoreUpdate() {
  const next = readLiveWindowSnapshot();
  if (cachedSnapshot && areSnapshotsEqual(cachedSnapshot, next)) {
    return;
  }
  cachedSnapshot = next;
  for (const listener of storeListeners) {
    listener();
  }
}

function scheduleStoreUpdate() {
  if (typeof requestAnimationFrame !== 'function') {
    commitStoreUpdate();
    return;
  }
  if (storeRafId !== null) return;
  storeRafId = requestAnimationFrame(() => {
    storeRafId = null;
    commitStoreUpdate();
  });
}

function attachGlobalListeners() {
  if (typeof window === 'undefined' || detachStoreListeners) return;

  const onEvent = () => scheduleStoreUpdate();
  window.addEventListener('resize', onEvent, { passive: true });
  window.addEventListener('orientationchange', onEvent, { passive: true });

  const vv = window.visualViewport;
  vv?.addEventListener('resize', onEvent, { passive: true });

  const nav = navigator as Navigator & { devicePosture?: DevicePostureLike };
  nav.devicePosture?.addEventListener('change', onEvent);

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
    mq.addEventListener?.('change', onEvent);
  }

  detachStoreListeners = () => {
    window.removeEventListener('resize', onEvent);
    window.removeEventListener('orientationchange', onEvent);
    vv?.removeEventListener('resize', onEvent);
    nav.devicePosture?.removeEventListener('change', onEvent);
    for (const mq of mediaQueries) {
      mq.removeEventListener?.('change', onEvent);
    }
    if (storeRafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(storeRafId);
      storeRafId = null;
    }
    detachStoreListeners = null;
    cachedSnapshot = null;
  };
}

function subscribeWindowStore(listener: () => void): () => void {
  storeListeners.add(listener);
  if (storeListeners.size === 1) {
    attachGlobalListeners();
  }
  return () => {
    storeListeners.delete(listener);
    if (storeListeners.size === 0) {
      detachStoreListeners?.();
    }
  };
}

function getWindowSnapshot(): LiveWindowStoreSnapshot {
  if (typeof window === 'undefined') {
    return SERVER_WINDOW_SNAPSHOT;
  }
  if (storeListeners.size > 0 && cachedSnapshot !== null) {
    return cachedSnapshot;
  }
  const next = readLiveWindowSnapshot();
  if (cachedSnapshot && areSnapshotsEqual(cachedSnapshot, next)) {
    return cachedSnapshot;
  }
  cachedSnapshot = next;
  return next;
}

function getServerWindowSnapshot(): LiveWindowStoreSnapshot {
  return SERVER_WINDOW_SNAPSHOT;
}

const CONTAINER_WIDTH_BUCKETS = [420, 480, 520, 600, 654, 720, 840, 900, 1440] as const;

function resolveWidthBucket(width: number): number {
  for (let i = 0; i < CONTAINER_WIDTH_BUCKETS.length; i++) {
    if (width < CONTAINER_WIDTH_BUCKETS[i]) return i;
  }
  return CONTAINER_WIDTH_BUCKETS.length;
}

export function useOrangeWindow(
  overrideWidth?: number,
  containerRef?: RefObject<HTMLElement | null>,
): OrangeWindowInfo {
  const contextSim = useOrangeFoldSimulation();
  const store = useSyncExternalStore(
    subscribeWindowStore,
    getWindowSnapshot,
    getServerWindowSnapshot,
  );
  const [containerWidth, setContainerWidth] = useState<number | null>(null);

  useEffect(() => {
    if (contextSim !== null || overrideWidth !== undefined || !containerRef) {
      return;
    }
    const el = containerRef.current;
    if (!el) return;

    // Only update state when crossing a breakpoint bucket so pane drags never trigger 1px subtree re-renders
    const applyWidth = (w: number) => {
      const nextW = Math.round(w);
      if (nextW <= 0) return;
      setContainerWidth((prev) => {
        if (prev === null) return nextW;
        return resolveWidthBucket(prev) === resolveWidthBucket(nextW) ? prev : nextW;
      });
    };

    const initialRect = el.getBoundingClientRect();
    if (initialRect.width > 0) {
      applyWidth(initialRect.width);
    }

    if (typeof ResizeObserver === 'undefined') {
      return;
    }

    let rafId: number | null = null;
    let latestRect: { width: number; height: number } | null = null;

    const ro = new ResizeObserver((entries) => {
      const entryRect = entries[0]?.contentRect;
      if (!entryRect || entryRect.width <= 0) return;
      latestRect = { width: entryRect.width, height: entryRect.height };
      if (typeof requestAnimationFrame !== 'function') {
        applyWidth(latestRect.width);
        return;
      }
      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        if (latestRect) {
          applyWidth(latestRect.width);
        }
      });
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
      if (rafId !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(rafId);
      }
    };
  }, [overrideWidth, contextSim, containerRef]);

  return useMemo(() => {
    if (overrideWidth !== undefined) {
      if (contextSim) {
        return buildSimulatedSnapshot({ ...contextSim, width: overrideWidth }, overrideWidth, store.height);
      }
      return classifyOrangeWindow(overrideWidth, store.height, { isSimulated: true });
    }
    if (contextSim) {
      return buildSimulatedSnapshot(contextSim, store.width, store.height);
    }
    // 容器宽度模式仅覆盖 width，高度保留视口高度，避免污染 heightClass / isCompactHeight
    const effectiveWidth =
      containerRef && containerWidth !== null ? containerWidth : store.width;
    return classifyOrangeWindow(effectiveWidth, store.height, {
      pointerType: store.pointerType,
      posture: store.posture,
      hinge: store.hinge,
      segments: store.segments,
      isSimulated: false,
    });
  }, [overrideWidth, contextSim, containerRef, containerWidth, store]);
}
