import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import * as TooltipPrimitive from '@radix-ui/react-tooltip';
import {
  colorSchemeToCssVars,
  darkOrangeColorScheme,
  lightOrangeColorScheme,
  orangeColorSchemeFromSeed,
  type OrangeColorScheme,
} from './colorScheme.js';
import { cn } from '../components/cn.js';
import { OrangePortalProvider } from '../components/OrangePortalContext.js';
import { OrangeLocaleProvider, type PartialOrangeLocale } from './OrangeLocaleContext.js';
import { OrangeFoldSimulationProvider, type OrangeFoldSimulation } from './useOrangeWindow.js';

export type OrangeThemeMode = 'system' | 'light' | 'dark';
export type OrangeDensity = 'comfortable' | 'compact';
export type OrangeNavStyle = 'duo' | 'classic';
export type OrangeRailSide = 'end' | 'start';

export interface OrangeThemeContextValue {
  mode: OrangeThemeMode;
  setMode: (mode: OrangeThemeMode) => void;
  resolvedDark: boolean;
  seedColor: string | null;
  setSeedColor: (seed: string | null) => void;
  tintSurfaces: boolean;
  setTintSurfaces: (tint: boolean) => void;
  density: OrangeDensity;
  setDensity: (density: OrangeDensity) => void;
  navStyle: OrangeNavStyle;
  setNavStyle: (style: OrangeNavStyle) => void;
  railSide: OrangeRailSide;
  setRailSide: (side: OrangeRailSide) => void;
  colors: OrangeColorScheme;
}

const OrangeThemeContext = createContext<OrangeThemeContextValue | null>(null);

function subscribeSystemDark(callback: () => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return () => {};
  }
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  mq.addEventListener('change', callback);
  return () => mq.removeEventListener('change', callback);
}

function getSystemDarkSnapshot(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

interface RootSnapshot {
  theme: string | undefined;
  density: string | undefined;
  colorScheme: string;
  hadDark: boolean;
  hadLight: boolean;
  metaEl: HTMLMetaElement | null;
  createdMeta: boolean;
  prevMetaColor: string | null;
  vars: Map<string, string>;
}

export interface OrangeThemeProviderProps {
  children: React.ReactNode;
  defaultMode?: OrangeThemeMode;
  mode?: OrangeThemeMode;
  onModeChange?: (mode: OrangeThemeMode) => void;
  defaultSeedColor?: string | null;
  seedColor?: string | null;
  onSeedColorChange?: (seed: string | null) => void;
  defaultTintSurfaces?: boolean;
  tintSurfaces?: boolean;
  onTintSurfacesChange?: (tint: boolean) => void;
  colorOverrides?: Partial<OrangeColorScheme>;
  defaultDensity?: OrangeDensity;
  density?: OrangeDensity;
  onDensityChange?: (density: OrangeDensity) => void;
  defaultNavStyle?: OrangeNavStyle;
  navStyle?: OrangeNavStyle;
  onNavStyleChange?: (style: OrangeNavStyle) => void;
  defaultRailSide?: OrangeRailSide;
  railSide?: OrangeRailSide;
  onRailSideChange?: (side: OrangeRailSide) => void;
  simulation?: OrangeFoldSimulation | null;
  applyToRoot?: boolean;
  /** SSR 首帧对齐参数：与服务端输出及宿主页首帧脚本一致，避免水合错配 */
  initialResolvedDark?: boolean;
  /** 可选文案覆写（默认简体中文） */
  locale?: PartialOrangeLocale;
  /** 开启后同步维护 `html.dark` / `html.light` class，便于 Tailwind `dark:` 与宿主页首帧脚本一致 */
  syncDarkClass?: boolean;
  /** 同步更新（或按需创建）`<meta name="theme-color">` 以适配 PWA/移动状态栏颜色 */
  themeColorMeta?: { light: string; dark: string };
  className?: string;
}

export function OrangeThemeProvider({
  children,
  defaultMode = 'system',
  mode: controlledMode,
  onModeChange,
  defaultSeedColor = '#FF6A1A',
  seedColor: controlledSeed,
  onSeedColorChange,
  defaultTintSurfaces = false,
  tintSurfaces: controlledTintSurfaces,
  onTintSurfacesChange,
  colorOverrides,
  defaultDensity = 'comfortable',
  density: controlledDensity,
  onDensityChange,
  defaultNavStyle = 'duo',
  navStyle: controlledNavStyle,
  onNavStyleChange,
  defaultRailSide = 'end',
  railSide: controlledRailSide,
  onRailSideChange,
  simulation,
  applyToRoot = true,
  initialResolvedDark = false,
  locale,
  syncDarkClass = false,
  themeColorMeta,
  className,
}: OrangeThemeProviderProps) {
  const [uncontrolledMode, setUncontrolledMode] = useState<OrangeThemeMode>(defaultMode);
  const [uncontrolledSeed, setUncontrolledSeed] = useState<string | null>(defaultSeedColor);
  const [uncontrolledTintSurfaces, setUncontrolledTintSurfaces] = useState<boolean>(defaultTintSurfaces);
  const [uncontrolledDensity, setUncontrolledDensity] = useState<OrangeDensity>(defaultDensity);
  const [uncontrolledNavStyle, setUncontrolledNavStyle] = useState<OrangeNavStyle>(defaultNavStyle);
  const [uncontrolledRailSide, setUncontrolledRailSide] = useState<OrangeRailSide>(defaultRailSide);
  const [localContainer, setLocalContainer] = useState<HTMLDivElement | null>(null);

  const systemDark = useSyncExternalStore(
    subscribeSystemDark,
    getSystemDarkSnapshot,
    () => initialResolvedDark,
  );

  const mode = controlledMode ?? uncontrolledMode;
  const seedColor = controlledSeed !== undefined ? controlledSeed : uncontrolledSeed;
  const tintSurfaces = controlledTintSurfaces ?? uncontrolledTintSurfaces;
  const density = controlledDensity ?? uncontrolledDensity;
  const navStyle = controlledNavStyle ?? uncontrolledNavStyle;
  const railSide = controlledRailSide ?? uncontrolledRailSide;

  const onModeChangeRef = useRef(onModeChange);
  onModeChangeRef.current = onModeChange;
  const onSeedColorChangeRef = useRef(onSeedColorChange);
  onSeedColorChangeRef.current = onSeedColorChange;
  const onTintSurfacesChangeRef = useRef(onTintSurfacesChange);
  onTintSurfacesChangeRef.current = onTintSurfacesChange;
  const onDensityChangeRef = useRef(onDensityChange);
  onDensityChangeRef.current = onDensityChange;
  const onNavStyleChangeRef = useRef(onNavStyleChange);
  onNavStyleChangeRef.current = onNavStyleChange;
  const onRailSideChangeRef = useRef(onRailSideChange);
  onRailSideChangeRef.current = onRailSideChange;

  const setMode = useCallback(
    (next: OrangeThemeMode) => {
      if (controlledMode === undefined) setUncontrolledMode(next);
      onModeChangeRef.current?.(next);
    },
    [controlledMode],
  );

  const setSeedColor = useCallback(
    (next: string | null) => {
      if (controlledSeed === undefined) setUncontrolledSeed(next);
      onSeedColorChangeRef.current?.(next);
    },
    [controlledSeed],
  );

  const setTintSurfaces = useCallback(
    (next: boolean) => {
      if (controlledTintSurfaces === undefined) setUncontrolledTintSurfaces(next);
      onTintSurfacesChangeRef.current?.(next);
    },
    [controlledTintSurfaces],
  );

  const setDensity = useCallback(
    (next: OrangeDensity) => {
      if (controlledDensity === undefined) setUncontrolledDensity(next);
      onDensityChangeRef.current?.(next);
    },
    [controlledDensity],
  );

  const setNavStyle = useCallback(
    (next: OrangeNavStyle) => {
      if (controlledNavStyle === undefined) setUncontrolledNavStyle(next);
      onNavStyleChangeRef.current?.(next);
    },
    [controlledNavStyle],
  );

  const setRailSide = useCallback(
    (next: OrangeRailSide) => {
      if (controlledRailSide === undefined) setUncontrolledRailSide(next);
      onRailSideChangeRef.current?.(next);
    },
    [controlledRailSide],
  );

  const resolvedDark = mode === 'dark' ? true : mode === 'light' ? false : systemDark;

  const colorOverridesKey = useMemo(
    () => (colorOverrides ? JSON.stringify(colorOverrides) : ''),
    [colorOverrides],
  );

  const colors = useMemo(() => {
    const base = seedColor
      ? orangeColorSchemeFromSeed(seedColor, resolvedDark, tintSurfaces)
      : resolvedDark
        ? darkOrangeColorScheme()
        : lightOrangeColorScheme();
    if (!colorOverridesKey) return base;
    return { ...base, ...(JSON.parse(colorOverridesKey) as Partial<OrangeColorScheme>) };
  }, [seedColor, resolvedDark, tintSurfaces, colorOverridesKey]);

  const cssVars = useMemo(() => colorSchemeToCssVars(colors), [colors]);

  const rootSnapshotRef = useRef<RootSnapshot | null>(null);
  const appliedKeysRef = useRef<Set<string>>(new Set());

  // Apply root updates incrementally without wiping & rewriting all 50+ vars on every theme change
  useEffect(() => {
    if (!applyToRoot || typeof document === 'undefined') return;
    const root = document.documentElement;

    if (!rootSnapshotRef.current) {
      rootSnapshotRef.current = {
        theme: root.dataset.orangeTheme,
        density: root.dataset.orangeDensity,
        colorScheme: root.style.colorScheme,
        hadDark: root.classList.contains('dark'),
        hadLight: root.classList.contains('light'),
        metaEl: null,
        createdMeta: false,
        prevMetaColor: null,
        vars: new Map(),
      };
    }
    const snapshot = rootSnapshotRef.current;

    root.dataset.orangeTheme = resolvedDark ? 'dark' : 'light';
    root.dataset.orangeDensity = density;
    root.style.colorScheme = resolvedDark ? 'dark' : 'light';
    if (syncDarkClass) {
      root.classList.toggle('dark', resolvedDark);
      root.classList.toggle('light', !resolvedDark);
    }

    if (themeColorMeta) {
      if (!snapshot.metaEl) {
        let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
        if (!meta && document.head) {
          meta = document.createElement('meta');
          meta.name = 'theme-color';
          document.head.appendChild(meta);
          snapshot.createdMeta = true;
        } else if (meta) {
          snapshot.prevMetaColor = meta.getAttribute('content');
        }
        snapshot.metaEl = meta;
      }
      snapshot.metaEl?.setAttribute(
        'content',
        resolvedDark ? themeColorMeta.dark : themeColorMeta.light,
      );
    }

    for (const [key, val] of Object.entries(cssVars)) {
      if (!snapshot.vars.has(key)) {
        snapshot.vars.set(key, root.style.getPropertyValue(key));
      }
      if (root.style.getPropertyValue(key) !== val) {
        root.style.setProperty(key, val);
      }
      appliedKeysRef.current.add(key);
    }
  }, [applyToRoot, resolvedDark, density, cssVars, syncDarkClass, themeColorMeta?.light, themeColorMeta?.dark]);

  // Restore original <html> state only when unmounting or turning off applyToRoot
  useEffect(() => {
    if (!applyToRoot || typeof document === 'undefined') return;
    return () => {
      const snapshot = rootSnapshotRef.current;
      if (!snapshot) return;
      const root = document.documentElement;
      if (snapshot.theme === undefined) delete root.dataset.orangeTheme;
      else root.dataset.orangeTheme = snapshot.theme;
      if (snapshot.density === undefined) delete root.dataset.orangeDensity;
      else root.dataset.orangeDensity = snapshot.density;
      root.style.colorScheme = snapshot.colorScheme;
      if (syncDarkClass) {
        root.classList.toggle('dark', snapshot.hadDark);
        root.classList.toggle('light', snapshot.hadLight);
      }
      if (snapshot.metaEl) {
        if (snapshot.createdMeta) {
          snapshot.metaEl.remove();
        } else if (snapshot.prevMetaColor === null) {
          snapshot.metaEl.removeAttribute('content');
        } else {
          snapshot.metaEl.setAttribute('content', snapshot.prevMetaColor);
        }
      }
      for (const [key, prevVal] of snapshot.vars) {
        if (prevVal) root.style.setProperty(key, prevVal);
        else root.style.removeProperty(key);
      }
      rootSnapshotRef.current = null;
      appliedKeysRef.current.clear();
    };
  }, [applyToRoot, syncDarkClass]);

  const value = useMemo<OrangeThemeContextValue>(
    () => ({
      mode,
      setMode,
      resolvedDark,
      seedColor,
      setSeedColor,
      tintSurfaces,
      setTintSurfaces,
      density,
      setDensity,
      navStyle,
      setNavStyle,
      railSide,
      setRailSide,
      colors,
    }),
    [
      mode,
      setMode,
      resolvedDark,
      seedColor,
      setSeedColor,
      tintSurfaces,
      setTintSurfaces,
      density,
      setDensity,
      navStyle,
      setNavStyle,
      railSide,
      setRailSide,
      colors,
    ],
  );

  const innerTree = (
    <TooltipPrimitive.Provider delayDuration={250} skipDelayDuration={300}>
      {locale ? <OrangeLocaleProvider locale={locale}>{children}</OrangeLocaleProvider> : children}
    </TooltipPrimitive.Provider>
  );

  const content = (
    <div
      ref={applyToRoot ? undefined : setLocalContainer}
      data-orange-theme={resolvedDark ? 'dark' : 'light'}
      data-orange-density={density}
      style={cssVars as React.CSSProperties}
      className={cn('min-h-0', className)}
    >
      {applyToRoot ? (
        innerTree
      ) : (
        <OrangePortalProvider value={localContainer}>{innerTree}</OrangePortalProvider>
      )}
    </div>
  );

  return (
    <OrangeThemeContext.Provider value={value}>
      {simulation !== undefined ? (
        <OrangeFoldSimulationProvider simulation={simulation}>
          {content}
        </OrangeFoldSimulationProvider>
      ) : (
        content
      )}
    </OrangeThemeContext.Provider>
  );
}

export function useOptionalOrangeTheme(): OrangeThemeContextValue | null {
  return useContext(OrangeThemeContext);
}

export function useOrangeTheme(): OrangeThemeContextValue {
  const ctx = useContext(OrangeThemeContext);
  if (!ctx) {
    throw new Error('useOrangeTheme 必须在 OrangeThemeProvider 内调用');
  }
  return ctx;
}
