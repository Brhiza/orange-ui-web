import { describe, expect, it } from 'vitest';
import { applyBipolarDetent, orangeColorSchemeFromSeed } from '../index';

describe('orange-ui-web darkroom primitives', () => {
  it('applyBipolarDetent snaps near zero center and preserves outer values', () => {
    expect(applyBipolarDetent(0.02, -1, 1, 0, 0.025)).toBe(0);
    expect(applyBipolarDetent(-0.04, -1, 1, 0, 0.025)).toBe(0);
    expect(applyBipolarDetent(0.18, -1, 1, 0, 0.025)).toBe(0.18);
    expect(applyBipolarDetent(0.02, -1, 1, 0, 0)).toBe(0.02);
  });

  it('orangeColorSchemeFromSeed preserves warm gold seed tones in dark and light modes', () => {
    const dark = orangeColorSchemeFromSeed('#E5B869', true);
    const light = orangeColorSchemeFromSeed('#B47A1E', false);
    expect(dark.primary.toUpperCase()).toBe('#E5B869');
    expect(light.primary.toUpperCase()).toBe('#B47A1E');
  });
});
