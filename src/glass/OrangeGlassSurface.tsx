import React, { useRef, useState } from 'react';
import { cn } from '../components/cn.js';
import { useOrangeTheme } from '../theme/OrangeThemeProvider.js';
import tokens from '../../tokens/orange-tokens.json';

export type OrangeGlassLevel = 'L0' | 'L1' | 'L2' | 'L3' | 'L4' | 'L5';
export type OrangeGlassTier = 'real' | 'soft' | 'off';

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
    const { resolvedDark } = useOrangeTheme();
    const innerRef = useRef<HTMLDivElement | null>(null);
    const [spot, setSpot] = useState<{ x: string; y: string; active: boolean }>({
      x: '50%',
      y: '50%',
      active: false,
    });

    const spec = tokens.glass[level];
    const blurPx = tier === 'off' ? 0 : tier === 'soft' ? Math.round(spec.blurPx * 0.65) : spec.blurPx;
    const bg =
      tier === 'off'
        ? 'var(--orange-floating-surface)'
        : resolvedDark
          ? spec.darkBg
          : spec.lightBg;
    const rim = resolvedDark ? spec.darkRim : spec.lightRim;
    const border = resolvedDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(15, 23, 42, 0.08)';

    const glassVars: Record<string, string | number> =
      tier === 'off'
        ? {
            backgroundColor: bg,
            border: '1px solid var(--orange-divider)',
          }
        : {
            '--orange-glass-blur': `${blurPx}px`,
            '--orange-glass-sat': spec.saturate,
            '--orange-glass-bg': bg,
            '--orange-glass-rim': rim,
            '--orange-glass-border': border,
            '--orange-spot-x': spot.x,
            '--orange-spot-y': spot.y,
            '--orange-spot-opacity': spot.active ? spec.innerLightOpacity : 0,
          };

    const setMergedRef = (node: HTMLDivElement | null) => {
      innerRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      if (interactiveLight && innerRef.current) {
        const rect = innerRef.current.getBoundingClientRect();
        const x = `${Math.round(e.clientX - rect.left)}px`;
        const y = `${Math.round(e.clientY - rect.top)}px`;
        setSpot({ x, y, active: true });
      }
      onPointerMove?.(e);
    };

    const handlePointerLeave = (e: React.PointerEvent<HTMLDivElement>) => {
      if (interactiveLight) {
        setSpot((prev) => ({ ...prev, active: false }));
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
          tier !== 'off' && GLASS_CLASS[level],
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
