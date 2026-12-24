import React, { useEffect, useRef, useState } from 'react';
import { cn } from '../components/cn.js';
import { useOptionalOrangeTheme } from '../theme/OrangeThemeProvider.js';
import tokens from '../../tokens/orange-tokens.json';

export type OrangeGlassLevel = 'L0' | 'L1' | 'L2' | 'L3' | 'L4' | 'L5';
export type OrangeGlassTier = 'real' | 'natural' | 'soft' | 'off';

const GLASS_BLUR_MULTIPLIER: Record<Exclude<OrangeGlassTier, 'off'>, number> = {
  real: 1,
  natural: 1.15,
  soft: 1.25,
};
// Cap blur radius to avoid heavy GPU compositing drops on foldable/mobile devices
const MAX_GLASS_BLUR_PX = 28;

const GLASS_CLASS: Record<OrangeGlassLevel, string> = {
  L0: 'orange-glass-l0',
  L1: 'orange-glass-l1',
  L2: 'orange-glass-l2',
  L3: 'orange-glass-l3',
  L4: 'orange-glass-l4',
  L5: 'orange-glass-l5',
};

export interface OrangeGlassSurfaceProps extends React.HTMLAttributes<HTMLDivElement> {
  level?: OrangeGlassLevel;
  tier?: OrangeGlassTier;
  interactiveLight?: boolean;
}

function readStandaloneDark(el: HTMLElement | null): boolean {
  if (el && typeof el.closest === 'function') {
    const ancestor = el.closest<HTMLElement>('[data-orange-theme]');
    if (ancestor?.dataset.orangeTheme === 'dark') return true;
    if (ancestor?.dataset.orangeTheme === 'light') return false;
  }
  if (typeof document !== 'undefined') {
    const attr = document.documentElement.dataset.orangeTheme;
    if (attr === 'dark') return true;
    if (attr === 'light') return false;
  }
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  return false;
}

function prefersReducedEffects(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return (
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    window.matchMedia('(prefers-reduced-transparency: reduce)').matches
  );
}

export const OrangeGlassSurface = /*#__PURE__*/ React.forwardRef<HTMLDivElement, OrangeGlassSurfaceProps>(
  (
    {
      level = 'L1',
      tier = 'real',
      interactiveLight = false,
      className,
      style,
      onPointerMove,
      onPointerLeave,
      children,
      ...props
    },
    ref,
  ) => {
    const theme = useOptionalOrangeTheme();
    const innerRef = useRef<HTMLDivElement | null>(null);
    const rafRef = useRef<number | null>(null);
    const latestPointRef = useRef<{ x: number; y: number } | null>(null);
    const [standaloneDark, setStandaloneDark] = useState(false);

    useEffect(() => {
      if (theme) return;
      const sync = () => setStandaloneDark(readStandaloneDark(innerRef.current));
      sync();
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      mq.addEventListener('change', sync);
      let obs: MutationObserver | undefined;
      if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined') {
        obs = new MutationObserver(sync);
        obs.observe(document.documentElement, {
          attributes: true,
          attributeFilter: ['data-orange-theme'],
          subtree: true,
        });
      }
      return () => {
        mq.removeEventListener('change', sync);
        obs?.disconnect();
      };
    }, [theme]);

    useEffect(() => {
      return () => {
        if (rafRef.current !== null && typeof cancelAnimationFrame === 'function') {
          cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
      };
    }, []);

    const spec = tokens.glass[level];
    const resolvedDark = theme ? theme.resolvedDark : standaloneDark;

    // Always emit --orange-glass-blur so real < natural < soft is deterministic (and capped at 28px).
    // Leave bg/rim/border to tokens.css .orange-glass-l0..l5 when governed by OrangeThemeProvider so CSS overrides work cleanly.
    const glassVars: Record<string, string | number> =
      tier === 'off'
        ? {}
        : {
            '--orange-glass-blur': `${Math.min(MAX_GLASS_BLUR_PX, Math.round(spec.blurPx * GLASS_BLUR_MULTIPLIER[tier]))}px`,
            ...(tier !== 'real' ? { '--orange-glass-sat': spec.saturate } : {}),
            ...(!theme && resolvedDark
              ? {
                  '--orange-glass-bg': spec.darkBg,
                  '--orange-glass-rim': spec.darkRim,
                  '--orange-glass-border': 'rgba(255, 255, 255, 0.14)',
                }
              : {}),
          };

    const setMergedRef = (node: HTMLDivElement | null) => {
      innerRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      if (
        e.pointerType !== 'touch' &&
        interactiveLight &&
        tier !== 'off' &&
        innerRef.current &&
        !prefersReducedEffects()
      ) {
        latestPointRef.current = { x: e.clientX, y: e.clientY };
        if (rafRef.current === null && typeof requestAnimationFrame === 'function') {
          rafRef.current = requestAnimationFrame(() => {
            rafRef.current = null;
            const el = innerRef.current;
            const pt = latestPointRef.current;
            if (!el || !pt) return;
            const rect = el.getBoundingClientRect();
            el.style.setProperty('--orange-spot-x', `${Math.round(pt.x - rect.left)}px`);
            el.style.setProperty('--orange-spot-y', `${Math.round(pt.y - rect.top)}px`);
            el.style.setProperty('--orange-spot-opacity', String(spec.innerLightOpacity));
          });
        }
      }
      onPointerMove?.(e);
    };

    const handlePointerLeave = (e: React.PointerEvent<HTMLDivElement>) => {
      if (rafRef.current !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      latestPointRef.current = null;
      if (interactiveLight && tier !== 'off' && innerRef.current) {
        innerRef.current.style.setProperty('--orange-spot-opacity', '0');
      }
      onPointerLeave?.(e);
    };

    return (
      <div
        ref={setMergedRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        style={{ ...glassVars, ...style }}
        className={cn(
          tier === 'off' ? 'orange-glass-off' : GLASS_CLASS[level],
          interactiveLight && tier !== 'off' && 'orange-glass-spotlight',
          className,
        )}
        {...props}
      >
        {children}
      </div>
    );
  },
);
OrangeGlassSurface.displayName = 'OrangeGlassSurface';
