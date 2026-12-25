import { describe, expect, it } from 'vitest';
import {
  colorSchemeToCssVars,
  darkOrangeColorScheme,
  lightOrangeColorScheme,
  orangeColorSchemeFromSeed,
} from '../theme/colorScheme';
import { classifyOrangeWindow } from '../theme/useOrangeWindow';

describe('OrangeColorScheme & Seed Derivation', () => {
  it('matches Android OriginOS 7 light & pure OLED dark tokens', () => {
    const light = lightOrangeColorScheme();
    const dark = darkOrangeColorScheme();

    expect(light.pageBackground).toBe('#F2F2F5');
    expect(light.cardSurface).toBe('#FFFFFF');
    expect(light.primary).toBe('#0F77FF');

    expect(dark.pageBackground).toBe('#000000');
    expect(dark.cardSurface).toBe('#1C1C1E');
    expect(dark.cardPressed).toBe('#2E2E30');
    expect(dark.sheetSurface).toBe('#242426');
    expect(dark.bottomNavSurface).toBe('#262629');
    expect(dark.dialogSurface).toBe('#2C2C2E');
    expect(dark.toastSurface).toBe('#2E2E32');
    expect(dark.floatingSurface).toBe('#333333');
    expect(dark.primary).toBe('#2785FF');
    expect(dark.onPrimary).toBe('#FFFFFF');
    expect(dark.actionLink).toBe('#7AA2FF');
    expect(dark.segmentedPill).toBe('#63636E');
    expect(dark.textHint).toBe('rgba(255, 255, 255, 0.35)');

    // OLED dark surface elevation strictly increases monotonically
    const hexLum = (hex: string) => {
      const n = Number.parseInt(hex.replace('#', ''), 16);
      const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
        const s = v / 255;
        return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
    };
    expect(hexLum(dark.pageBackground)).toBeLessThan(hexLum(dark.cardSurface));
    expect(hexLum(dark.cardSurface)).toBeLessThan(hexLum(dark.sheetSurface));
    expect(hexLum(dark.sheetSurface)).toBeLessThan(hexLum(dark.bottomNavSurface));
    expect(hexLum(dark.bottomNavSurface)).toBeLessThan(hexLum(dark.dialogSurface));
    expect(hexLum(dark.dialogSurface)).toBeLessThan(hexLum(dark.toastSurface));
    expect(hexLum(dark.toastSurface)).toBeLessThan(hexLum(dark.floatingSurface));
  });

  it('chooses dark foreground only for genuinely bright seeds', () => {
    const goldDark = orangeColorSchemeFromSeed('#F2D27A', true);
    expect(goldDark.onPrimary).toBe('#0A0A0A');
    const yellowDark = orangeColorSchemeFromSeed('#FFEA00', true);
    expect(yellowDark.onPrimary).toBe('#0A0A0A');
    const yellowLight = orangeColorSchemeFromSeed('#FFEA00', false);
    expect(yellowLight.onPrimary).toBe('#FFFFFF');
  });

  it('derives crisp white-on-brand primary and switchTrackOn from Tangerine and warm orange seeds', () => {
    const light = orangeColorSchemeFromSeed('#FF6A1A', false);
    const dark = orangeColorSchemeFromSeed('#FF6A1A', true);
    const warmLight = orangeColorSchemeFromSeed('#E07A3C', false);
    const warmDark = orangeColorSchemeFromSeed('#E07A3C', true);

    expect(light.primary).not.toBe('#0F77FF');
    expect(light.onPrimary).toBe('#FFFFFF');
    expect(dark.onPrimary).toBe('#FFFFFF');
    expect(warmLight.onPrimary).toBe('#FFFFFF');
    expect(warmDark.onPrimary).toBe('#FFFFFF');
    expect(orangeColorSchemeFromSeed('#0033AA', false).onPrimary).toBe('#FFFFFF');
    expect(light.switchTrackOn).toContain('0.20)');
    expect(dark.switchTrackOn).toContain('0.30)');
    expect(dark.pageBackground).toBe('#000000');
  });

  it('tints surfaces subtly only when tintSurfaces is true', () => {
    const plainLight = orangeColorSchemeFromSeed('#FF6A1A', false, false);
    const tintedLight = orangeColorSchemeFromSeed('#FF6A1A', false, true);
    expect(plainLight.pageBackground).toBe('#F2F2F5');
    expect(tintedLight.pageBackground).not.toBe('#F2F2F5');

    const plainDark = orangeColorSchemeFromSeed('#FF6A1A', true, false);
    const tintedDark = orangeColorSchemeFromSeed('#FF6A1A', true, true);
    expect(plainDark.cardSurface).toBe('#1C1C1E');
    expect(tintedDark.cardSurface).not.toBe('#1C1C1E');
  });

  it('maps scheme to CSS custom properties', () => {
    const vars = colorSchemeToCssVars(darkOrangeColorScheme());
    expect(vars['--orange-page-bg']).toBe('#000000');
    expect(vars['--orange-primary']).toBe('#2785FF');
    expect(vars['--orange-segmented-track']).toBe('rgba(255, 255, 255, 0.06)');
    expect(vars['--orange-segmented-pill']).toBe('#63636E');
    expect(vars['--orange-segmented-pill-border']).toBe('rgba(255, 255, 255, 0.24)');
  });
});

describe('classifyOrangeWindow breakpoints', () => {
  it('classifies phone, Fold6 inner, and desktop widths accurately', () => {
    const phone = classifyOrangeWindow(390, 844);
    expect(phone.widthClass).toBe('compact');
    expect(phone.isFoldInner).toBe(false);
    expect(phone.usePermanentSidebar).toBe(false);

    const foldMin = classifyOrangeWindow(600, 900);
    expect(foldMin.widthClass).toBe('medium');
    expect(foldMin.isFoldInner).toBe(true);
    expect(foldMin.usePermanentSidebar).toBe(false);

    // Fold6 inner screen (841dp) stays in Duo/Rail mode, not permanent sidebar
    const fold6 = classifyOrangeWindow(841, 940);
    expect(fold6.widthClass).toBe('expanded');
    expect(fold6.isFoldInner).toBe(true);
    expect(fold6.usePermanentSidebar).toBe(false);

    const desktopMin = classifyOrangeWindow(900, 800);
    expect(desktopMin.usePermanentSidebar).toBe(true);
    expect(desktopMin.isFoldInner).toBe(false);

    const desktopWide = classifyOrangeWindow(1440, 900);
    expect(desktopWide.usePermanentSidebar).toBe(true);
    expect(desktopWide.useTwoPaneLayout).toBe(true);
    expect(desktopWide.isFoldInner).toBe(false);
  });
});
