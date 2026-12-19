import React, { useEffect, useRef, useState } from 'react';
import { cn } from '../components/cn.js';
import { useOptionalOrangeTheme } from '../theme/OrangeThemeProvider.js';
import tokens from '../../tokens/orange-tokens.json';

export type OrangeGlassLevel = 'L0' | 'L1' | 'L2' | 'L3' | 'L4' | 'L5';
export type OrangeGlassTier = 'real' | 'natural' | 'soft' | 'off';

const GLASS_BLUR_MULTIPLIER: Record<Exclude<OrangeGlassTier, 'off'>, number> = {
  real: 1,
  natural: 1.15,
  soft: 1.35,
};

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

function readStandaloneDark(): boolean {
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

export const OrangeGlassSurface = React.forwardRef<HTMLDivElement, OrangeGlassSurfaceProps>(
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
    const [standaloneDark, setStandaloneDark] = useState(false);

    useEffect(() => {
      if (theme) return;
      const sync = () => setStandaloneDark(readStandaloneDark());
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
        });
      }
      return () => {
        mq.removeEventListener('change', sync);
        obs?.disconnect();
      };
    }, [theme]);

    const resolvedDark = theme ? theme.resolvedDark : standaloneDark;
    const innerRef = useRef<HTMLDivElement | null>(null);

    const spec = tokens.glass[level];
    const blurPx =
      tier === 'off' ? 0 : Math.round(spec.blurPx * GLASS_BLUR_MULTIPLIER[tier]);
    const bg = resolvedDark ? spec.darkBg : spec.lightBg;
    const rim = resolvedDark ? spec.darkRim : spec.lightRim;
    const border = resolvedDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(15, 23, 42, 0.08)';

    const glassVars: Record<string, string | number> =
      tier === 'off'
        ? {}
        : {
            '--orange-glass-blur': `${blurPx}px`,
            '--orange-glass-sat': spec.saturate,
            '--orange-glass-bg': bg,
            '--orange-glass-rim': rim,
            '--orange-glass-border': border,
          };

    const setMergedRef = (node: HTMLDivElement | null) => {
      innerRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.pointerType !== 'touch' && interactiveLight && tier !== 'off' && innerRef.current) {
        const rect = innerRef.current.getBoundingClientRect();
        const x = `${Math.round(e.clientX - rect.left)}px`;
        const y = `${Math.round(e.clientY - rect.top)}px`;
        innerRef.current.style.setProperty('--orange-spot-x', x);
        innerRef.current.style.setProperty('--orange-spot-y', y);
        innerRef.current.style.setProperty('--orange-spot-opacity', String(spec.innerLightOpacity));
      }
      onPointerMove?.(e);
    };

    const handlePointerLeave = (e: React.PointerEvent<HTMLDivElement>) => {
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
          tier === 'off'
            ? 'border border-[var(--orange-divider)] bg-[var(--orange-floating-surface)]'
            : GLASS_CLASS[level],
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
