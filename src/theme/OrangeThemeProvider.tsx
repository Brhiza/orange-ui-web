import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  colorSchemeToCssVars,
  darkOrangeColorScheme,
  lightOrangeColorScheme,
  orangeColorSchemeFromSeed,
  type OrangeColorScheme,
} from './colorScheme.js';
import { cn } from '../components/cn.js';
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
  /** 开启后同步维护 `html.dark` / `html.light` class，便于 Tailwind `dark:` 与宿主页首帧脚本一致 */
  syncDarkClass?: boolean;
  /** 同步更新 `<meta name="theme-color">` 以适配 PWA/移动状态栏颜色 */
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
  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false,
  );

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    setSystemDark(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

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

  useEffect(() => {
    if (!applyToRoot || typeof document === 'undefined') return;
    const root = document.documentElement;
    const prevTheme = root.dataset.orangeTheme;
    const prevDensity = root.dataset.orangeDensity;
    const prevColorScheme = root.style.colorScheme;
    const hadDark = root.classList.contains('dark');
    const hadLight = root.classList.contains('light');
    const metaEl = themeColorMeta ? document.querySelector<HTMLMetaElement>('meta[name="theme-color"]') : null;
    const prevMetaColor = metaEl?.getAttribute('content') ?? null;
    const prevVars = Object.keys(cssVars).map((key) => [key, root.style.getPropertyValue(key)] as const);

    root.dataset.orangeTheme = resolvedDark ? 'dark' : 'light';
    root.dataset.orangeDensity = density;
    root.style.colorScheme = resolvedDark ? 'dark' : 'light';
    if (syncDarkClass) {
      root.classList.toggle('dark', resolvedDark);
      root.classList.toggle('light', !resolvedDark);
    }
    if (metaEl && themeColorMeta) {
      metaEl.setAttribute('content', resolvedDark ? themeColorMeta.dark : themeColorMeta.light);
    }
    for (const [key, val] of Object.entries(cssVars)) {
      root.style.setProperty(key, val);
    }

    return () => {
      if (prevTheme === undefined) delete root.dataset.orangeTheme;
      else root.dataset.orangeTheme = prevTheme;
      if (prevDensity === undefined) delete root.dataset.orangeDensity;
      else root.dataset.orangeDensity = prevDensity;
      root.style.colorScheme = prevColorScheme;
      if (syncDarkClass) {
        root.classList.toggle('dark', hadDark);
        root.classList.toggle('light', hadLight);
      }
      if (metaEl) {
        if (prevMetaColor === null) metaEl.removeAttribute('content');
        else metaEl.setAttribute('content', prevMetaColor);
      }
      for (const [key, prevVal] of prevVars) {
        if (prevVal) root.style.setProperty(key, prevVal);
        else root.style.removeProperty(key);
      }
    };
  }, [applyToRoot, resolvedDark, density, cssVars, syncDarkClass, themeColorMeta?.light, themeColorMeta?.dark]);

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

  const content = (
    <div
      data-orange-theme={resolvedDark ? 'dark' : 'light'}
      data-orange-density={density}
      style={cssVars as React.CSSProperties}
      className={cn('min-h-0', className)}
    >
      {children}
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
