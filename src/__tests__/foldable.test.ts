import { describe, expect, it } from 'vitest';
import {
  classifyOrangeWindow,
  deriveFoldStateFromSegments,
} from '../theme/useOrangeWindow';
import { resolveAdaptiveColumnCount } from '../navigation/OrangeResponsiveLayout';

describe('Foldable posture & viewport segment derivation', () => {
  it('detects book posture and exact vertical hinge width from side-by-side segments', () => {
    const res = deriveFoldStateFromSegments([
      { left: 0, top: 0, width: 410, height: 900 },
      { left: 431, top: 0, width: 410, height: 900 },
    ]);
    expect(res.posture).toBe('book');
    expect(res.hinge.isSeparating).toBe(true);
    expect(res.hinge.orientation).toBe('vertical');
    expect(res.hinge.width).toBe(21);
    expect(res.hinge.primaryRatio).toBeCloseTo(0.5, 4);
  });

  it('detects tabletop posture and exact horizontal hinge height from stacked segments', () => {
    const res = deriveFoldStateFromSegments([
      { left: 0, top: 0, width: 841, height: 420 },
      { left: 0, top: 444, width: 841, height: 456 },
    ]);
    expect(res.posture).toBe('tabletop');
    expect(res.hinge.isSeparating).toBe(true);
    expect(res.hinge.orientation).toBe('horizontal');
    expect(res.hinge.height).toBe(24);
    expect(res.hinge.primaryRatio).toBeCloseTo(420 / 876, 4);
  });

  it('returns flat for single segment and infers folded posture when hint is folded', () => {
    const flat = deriveFoldStateFromSegments([{ left: 0, top: 0, width: 841, height: 900 }]);
    expect(flat.posture).toBe('flat');
    expect(flat.hinge.isSeparating).toBe(false);

    const foldedLandscape = deriveFoldStateFromSegments([], 'folded', 900, 700);
    expect(foldedLandscape.posture).toBe('book');
    expect(foldedLandscape.hinge.isSeparating).toBe(true);

    const foldedPortrait = deriveFoldStateFromSegments([], 'folded', 700, 900);
    expect(foldedPortrait.posture).toBe('tabletop');
    expect(foldedPortrait.hinge.isSeparating).toBe(true);
  });
});

describe('Fold6 formFactor, breakpoints & adaptive columns', () => {
  it('classifies outer phone, Fold6 inner (841px), and desktop correctly', () => {
    const outer = classifyOrangeWindow(390, 844);
    expect(outer.formFactor).toBe('phone');
    expect(outer.usePermanentSidebar).toBe(false);
    expect(outer.useTwoPaneLayout).toBe(false);

    const foldMin = classifyOrangeWindow(600, 900);
    expect(foldMin.formFactor).toBe('fold-inner');
    expect(foldMin.useTwoPaneLayout).toBe(true);

    const fold6 = classifyOrangeWindow(841, 900);
    expect(fold6.formFactor).toBe('fold-inner');
    expect(fold6.usePermanentSidebar).toBe(false);
    expect(fold6.useTwoPaneLayout).toBe(true);

    const desktop = classifyOrangeWindow(900, 800);
    expect(desktop.formFactor).toBe('desktop');
    expect(desktop.usePermanentSidebar).toBe(true);

    const narrowTabletop = classifyOrangeWindow(480, 720, { posture: 'tabletop' });
    expect(narrowTabletop.useTwoPaneLayout).toBe(true);
  });

  it('resolves 1 / 2 / 3 adaptive columns for phone / Fold6 / desktop', () => {
    expect(resolveAdaptiveColumnCount('phone')).toBe(1);
    expect(resolveAdaptiveColumnCount('fold-inner')).toBe(2);
    expect(resolveAdaptiveColumnCount('desktop')).toBe(3);
  });
});
