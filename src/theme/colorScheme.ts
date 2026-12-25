export interface OrangeColorScheme {
  pageBackground: string;
  cardSurface: string;
  cardPressed: string;
  cardHover: string;
  sheetSurface: string;
  dialogSurface: string;
  floatingSurface: string;
  bottomNavSurface: string;
  inputSurface: string;
  segmentedTrack: string;
  segmentedPill: string;
  segmentedPillBorder: string;
  divider: string;
  hairline: string;
  outline: string;
  primary: string;
  onPrimary: string;
  actionLink: string;
  destructive: string;
  onDestructive: string;
  badge: string;
  focusRing: string;
  textPrimary: string;
  textToolbar: string;
  textSecondary: string;
  textTertiary: string;
  textHint: string;
  textDisabled: string;
  surfaceDisabled: string;
  buttonGrayFill: string;
  buttonGrayText: string;
  buttonGrayHover: string;
  switchTrackOff: string;
  switchTrackOn: string;
  switchRingOff: string;
  switchRingOn: string;
  switchThumb: string;
  sliderTrack: string;
  sliderActive: string;
  sliderThumb: string;
  checkboxFrame: string;
  navSelectionPill: string;
  navNormalText: string;
  scrim: string;
  bannerSurface: string;
  toastSurface: string;
  success: string;
  onSuccess: string;
  warning: string;
  onWarning: string;
  info: string;
  onInfo: string;
  hoverSubtle: string;
  hoverOverlay: string;
  detentTick: string;
  thumbBorder: string;
  scrollbarThumb: string;
}

export interface OrangeColorSeedPreset {
  id: string;
  displayName: string;
  seedColor: string | null;
}

export const ORANGE_SEED_PRESETS: readonly OrangeColorSeedPreset[] = [
  { id: 'originBlue', displayName: 'OriginOS 蓝', seedColor: null },
  { id: 'tangerine', displayName: '橘子橙', seedColor: '#FF6A1A' },
  { id: 'crimson', displayName: '绯红', seedColor: '#E53955' },
  { id: 'emerald', displayName: '翠绿', seedColor: '#10A86B' },
  { id: 'amber', displayName: '琥珀', seedColor: '#E68A00' },
];

export function lightOrangeColorScheme(): OrangeColorScheme {
  return {
    pageBackground: '#F2F2F5',
    cardSurface: '#FFFFFF',
    cardPressed: '#E6E6E9',
    cardHover: '#E6E6E9',
    sheetSurface: '#F6F4F5',
    dialogSurface: '#FFFFFF',
    floatingSurface: '#FFFFFF',
    bottomNavSurface: '#FFFFFF',
    inputSurface: 'rgba(0, 0, 0, 0.05)',
    segmentedTrack: 'rgba(0, 0, 0, 0.055)',
    segmentedPill: '#FFFFFF',
    segmentedPillBorder: 'rgba(0, 0, 0, 0.06)',
    divider: 'rgba(0, 0, 0, 0.15)',
    hairline: 'rgba(0, 0, 0, 0.15)',
    outline: 'rgba(0, 0, 0, 0.16)',
    primary: '#0F77FF',
    onPrimary: '#FFFFFF',
    actionLink: '#456FFF',
    destructive: '#FF3636',
    onDestructive: '#FFFFFF',
    badge: '#F41222',
    focusRing: '#0F77FF',
    textPrimary: 'rgba(0, 0, 0, 0.90)',
    textToolbar: '#000000',
    textSecondary: 'rgba(0, 0, 0, 0.47)',
    textTertiary: 'rgba(0, 0, 0, 0.30)',
    textHint: 'rgba(0, 0, 0, 0.20)',
    textDisabled: 'rgba(0, 0, 0, 0.28)',
    surfaceDisabled: 'rgba(0, 0, 0, 0.04)',
    buttonGrayFill: 'rgba(0, 0, 0, 0.05)',
    buttonGrayText: 'rgba(0, 0, 0, 0.80)',
    buttonGrayHover: 'rgba(0, 0, 0, 0.09)',
    switchTrackOff: 'rgba(204, 204, 204, 0.36)',
    switchTrackOn: 'rgba(15, 119, 255, 0.20)',
    switchRingOff: '#CCCCCC',
    switchRingOn: '#0F77FF',
    switchThumb: '#FFFFFF',
    sliderTrack: 'rgba(0, 0, 0, 0.08)',
    sliderActive: '#0F77FF',
    sliderThumb: '#FFFFFF',
    checkboxFrame: 'rgba(0, 0, 0, 0.12)',
    navSelectionPill: 'rgba(237, 237, 237, 0.80)',
    navNormalText: 'rgba(0, 0, 0, 0.65)',
    scrim: 'rgba(0, 0, 0, 0.30)',
    bannerSurface: '#E6E6EB',
    toastSurface: '#FFFFFF',
    success: '#12B85A',
    onSuccess: '#06210F',
    warning: '#FF9500',
    onWarning: '#1A1200',
    info: '#0F77FF',
    onInfo: '#FFFFFF',
    hoverSubtle: 'rgba(0, 0, 0, 0.05)',
    hoverOverlay: 'rgba(0, 0, 0, 0.05)',
    detentTick: 'rgba(0, 0, 0, 0.35)',
    thumbBorder: 'rgba(0, 0, 0, 0.12)',
    scrollbarThumb: 'rgba(0, 0, 0, 0.24)',
  };
}

export function darkOrangeColorScheme(): OrangeColorScheme {
  return {
    pageBackground: '#000000',
    cardSurface: '#1C1C1E',
    cardPressed: '#2E2E30',
    cardHover: '#2A2A2D',
    sheetSurface: '#242426',
    dialogSurface: '#2C2C2E',
    floatingSurface: '#333333',
    bottomNavSurface: '#262629',
    inputSurface: 'rgba(255, 255, 255, 0.15)',
    segmentedTrack: 'rgba(255, 255, 255, 0.06)',
    segmentedPill: '#63636E',
    segmentedPillBorder: 'rgba(255, 255, 255, 0.24)',
    divider: 'rgba(255, 255, 255, 0.15)',
    hairline: 'rgba(255, 255, 255, 0.15)',
    outline: 'rgba(255, 255, 255, 0.18)',
    primary: '#2785FF',
    onPrimary: '#FFFFFF',
    actionLink: '#7AA2FF',
    destructive: '#FF4A4A',
    onDestructive: '#FFFFFF',
    badge: '#F41222',
    focusRing: '#7AA2FF',
    textPrimary: 'rgba(255, 255, 255, 0.90)',
    textToolbar: 'rgba(255, 255, 255, 0.85)',
    textSecondary: 'rgba(255, 255, 255, 0.65)',
    textTertiary: 'rgba(255, 255, 255, 0.50)',
    textHint: 'rgba(255, 255, 255, 0.35)',
    textDisabled: 'rgba(255, 255, 255, 0.30)',
    surfaceDisabled: 'rgba(255, 255, 255, 0.06)',
    buttonGrayFill: 'rgba(255, 255, 255, 0.12)',
    buttonGrayText: 'rgba(255, 255, 255, 0.95)',
    buttonGrayHover: 'rgba(255, 255, 255, 0.18)',
    switchTrackOff: 'rgba(115, 115, 115, 0.72)',
    switchTrackOn: 'rgba(39, 133, 255, 0.30)',
    switchRingOff: '#737373',
    switchRingOn: '#2785FF',
    switchThumb: '#000000',
    sliderTrack: 'rgba(255, 255, 255, 0.15)',
    sliderActive: '#2785FF',
    sliderThumb: '#000000',
    checkboxFrame: 'rgba(255, 255, 255, 0.50)',
    navSelectionPill: 'rgba(28, 111, 230, 0.22)',
    navNormalText: 'rgba(255, 255, 255, 0.65)',
    scrim: 'rgba(0, 0, 0, 0.45)',
    bannerSurface: '#282828',
    toastSurface: '#2E2E32',
    success: '#22C96B',
    onSuccess: '#06210F',
    warning: '#FFA41C',
    onWarning: '#1A1200',
    info: '#4797FF',
    onInfo: '#041A33',
    hoverSubtle: 'rgba(255, 255, 255, 0.10)',
    hoverOverlay: 'rgba(255, 255, 255, 0.10)',
    detentTick: 'rgba(255, 255, 255, 0.65)',
    thumbBorder: 'rgba(255, 255, 255, 0.28)',
    scrollbarThumb: 'rgba(255, 255, 255, 0.24)',
  };
}

interface Rgb {
  r: number;
  g: number;
  b: number;
}

const VALID_HEX_RE = /^([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const DEFAULT_SEED_RGB: Rgb = { r: 15 / 255, g: 119 / 255, b: 1 };

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function parseHexToRgb(hex: string): Rgb {
  const clean = hex.trim().replace(/^#/, '');
  if (!VALID_HEX_RE.test(clean)) {
    return DEFAULT_SEED_RGB;
  }
  const expanded =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.slice(0, 6);
  const num = Number.parseInt(expanded, 16);
  if (Number.isNaN(num)) {
    return DEFAULT_SEED_RGB;
  }
  return {
    r: ((num >> 16) & 0xff) / 255,
    g: ((num >> 8) & 0xff) / 255,
    b: (num & 0xff) / 255,
  };
}

function rgbToHex({ r, g, b }: Rgb): string {
  const toHex = (n: number) =>
    Math.round(clamp(n, 0, 1) * 255)
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function rgbToRgbaString({ r, g, b }: Rgb, alpha: number): string {
  const r255 = Math.round(clamp(r, 0, 1) * 255);
  const g255 = Math.round(clamp(g, 0, 1) * 255);
  const b255 = Math.round(clamp(b, 0, 1) * 255);
  return `rgba(${r255}, ${g255}, ${b255}, ${alpha.toFixed(2)})`;
}

function rgbToHsl({ r, g, b }: Rgb): [number, number, number] {
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  const delta = maxC - minC;
  const l = (maxC + minC) * 0.5;
  const s = delta === 0 ? 0 : delta / Math.max(1 - Math.abs(2 * l - 1), 1e-5);
  let h = 0;
  if (delta !== 0) {
    if (maxC === r) h = 60 * (((g - b) / delta) % 6);
    else if (maxC === g) h = 60 * ((b - r) / delta + 2);
    else h = 60 * ((r - g) / delta + 4);
  }
  return [(h + 360) % 360, clamp(s, 0, 1), clamp(l, 0, 1)];
}

function hslToRgb(hue: number, saturation: number, lightness: number): Rgb {
  const h = ((hue % 360) + 360) % 360;
  const s = clamp(saturation, 0, 1);
  const l = clamp(lightness, 0, 1);
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c * 0.5;
  let r1 = 0;
  let g1 = 0;
  let b1 = 0;
  if (h < 60) [r1, g1, b1] = [c, x, 0];
  else if (h < 120) [r1, g1, b1] = [x, c, 0];
  else if (h < 180) [r1, g1, b1] = [0, c, x];
  else if (h < 240) [r1, g1, b1] = [0, x, c];
  else if (h < 300) [r1, g1, b1] = [x, 0, c];
  else [r1, g1, b1] = [c, 0, x];
  return {
    r: clamp(r1 + m, 0, 1),
    g: clamp(g1 + m, 0, 1),
    b: clamp(b1 + m, 0, 1),
  };
}

function lerpHex(hexA: string, hexB: string, t: number): string {
  const a = parseHexToRgb(hexA);
  const b = parseHexToRgb(hexB);
  return rgbToHex({
    r: a.r + (b.r - a.r) * t,
    g: a.g + (b.g - a.g) * t,
    b: a.b + (b.b - a.b) * t,
  });
}

function srgbToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance({ r, g, b }: Rgb): number {
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
}

function contrastRatio(lumA: number, lumB: number): number {
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

function quantizeRgb({ r, g, b }: Rgb): Rgb {
  return {
    r: Math.round(clamp(r, 0, 1) * 255) / 255,
    g: Math.round(clamp(g, 0, 1) * 255) / 255,
    b: Math.round(clamp(b, 0, 1) * 255) / 255,
  };
}

/**
 * Adjusts HSL lightness by binary search until WCAG contrast ratio against `bgLum` meets `minRatio`
 * after 8-bit sRGB quantization (matching the exact emitted hex value).
 */
function ensureContrastAgainstBg(
  rgb: Rgb,
  bgLum: number,
  darkTheme: boolean,
  minRatio: number,
): Rgb {
  const qInitial = quantizeRgb(rgb);
  if (contrastRatio(relativeLuminance(qInitial), bgLum) >= minRatio) {
    return qInitial;
  }
  const [h, s, startL] = rgbToHsl(rgb);
  let lo = darkTheme ? startL : 0.04;
  let hi = darkTheme ? 0.96 : startL;
  let best = quantizeRgb(hslToRgb(h, s, darkTheme ? hi : lo));
  if (contrastRatio(relativeLuminance(best), bgLum) < minRatio) {
    return best;
  }
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) * 0.5;
    const candidate = quantizeRgb(hslToRgb(h, s, mid));
    const passes = contrastRatio(relativeLuminance(candidate), bgLum) >= minRatio;
    if (darkTheme) {
      if (passes) {
        best = candidate;
        hi = mid;
      } else {
        lo = mid;
      }
    } else {
      if (passes) {
        best = candidate;
        lo = mid;
      } else {
        hi = mid;
      }
    }
  }
  return best;
}

function normalizePrimaryForMode(seedRgb: Rgb, darkTheme: boolean): Rgb {
  const [h, s, l] = rgbToHsl(seedRgb);
  const saturation = s < 0.08 ? s : Math.max(s, 0.55);
  const lightness = darkTheme ? clamp(l, 0.45, 0.68) : clamp(l, 0.36, 0.52);
  return hslToRgb(h, saturation, lightness);
}

function shiftHueAndClamp(primaryRgb: Rgb, hueDelta: number, darkTheme: boolean): Rgb {
  const [h, s, l] = rgbToHsl(primaryRgb);
  const hue = (((h + hueDelta) % 360) + 360) % 360;
  const saturation = s < 0.08 ? s : clamp(s, 0.45, 0.85);
  const lightness = darkTheme ? clamp(l, 0.58, 0.72) : clamp(l, 0.42, 0.56);
  return hslToRgb(hue, saturation, lightness);
}

function accessibleOnColor(bg: Rgb): string {
  // Only switch to dark ink on genuinely bright colors (yellow, bright warm gold, pastel cyan);
  // keep crisp pure white on standard saturated brand colors (blue, orange, red, green, amber).
  return relativeLuminance(bg) > 0.45 ? '#0A0A0A' : '#FFFFFF';
}

/**
 * 基于任意种子色生成与 Android `orange-ui` 同源的明暗色板。
 */
export function orangeColorSchemeFromSeed(
  seedColor: string,
  darkTheme: boolean,
  tintSurfaces = false,
): OrangeColorScheme {
  const base = darkTheme ? darkOrangeColorScheme() : lightOrangeColorScheme();
  const initialPrimary = normalizePrimaryForMode(parseHexToRgb(seedColor), darkTheme);
  const prePrimaryHex = rgbToHex(initialPrimary);

  const pageBackground =
    tintSurfaces && !darkTheme ? lerpHex(base.pageBackground, prePrimaryHex, 0.03) : base.pageBackground;
  const cardSurface =
    tintSurfaces && darkTheme ? lerpHex(base.cardSurface, prePrimaryHex, 0.04) : base.cardSurface;
  const bannerSurface = tintSurfaces
    ? lerpHex(base.bannerSurface, prePrimaryHex, darkTheme ? 0.06 : 0.04)
    : base.bannerSurface;

  const cardBgLum = relativeLuminance(parseHexToRgb(cardSurface));
  // Ensure primary graphics/focus ring meet >= 3.0:1 against card surface (fixes neon yellow/cyan seeds)
  let primaryRgb = ensureContrastAgainstBg(initialPrimary, cardBgLum, darkTheme, 3.0);
  let onPrimary = accessibleOnColor(primaryRgb);
  // Keep saturated brand colors legible with white text by gently darkening overly light seeds
  if (onPrimary === '#FFFFFF' && contrastRatio(1, relativeLuminance(primaryRgb)) < 3.15) {
    const darkened = ensureContrastAgainstBg(primaryRgb, 1, false, 3.2);
    if (darkTheme) {
      // Keep dark-mode primary vivid against dark card surfaces as well
      primaryRgb =
        contrastRatio(relativeLuminance(darkened), cardBgLum) >= 3.0 ? darkened : primaryRgb;
    } else {
      primaryRgb = darkened;
    }
    onPrimary = accessibleOnColor(primaryRgb);
  }
  const primaryHex = rgbToHex(primaryRgb);

  // Ensure actionLink text meets WCAG AA >= 4.5:1 against card surface
  const rawActionLink = shiftHueAndClamp(primaryRgb, 10, darkTheme);
  const actionLink = rgbToHex(ensureContrastAgainstBg(rawActionLink, cardBgLum, darkTheme, 4.5));

  return {
    ...base,
    pageBackground,
    cardSurface,
    bannerSurface,
    primary: primaryHex,
    onPrimary,
    focusRing: primaryHex,
    actionLink,
    switchTrackOn: rgbToRgbaString(primaryRgb, darkTheme ? 0.3 : 0.2),
    switchRingOn: primaryHex,
    sliderActive: primaryHex,
  };
}

export function colorSchemeToCssVars(scheme: OrangeColorScheme): Record<string, string> {
  return {
    '--orange-page-bg': scheme.pageBackground,
    '--orange-card-surface': scheme.cardSurface,
    '--orange-card-pressed': scheme.cardPressed,
    '--orange-card-hover': scheme.cardHover,
    '--orange-sheet-surface': scheme.sheetSurface,
    '--orange-dialog-surface': scheme.dialogSurface,
    '--orange-floating-surface': scheme.floatingSurface,
    '--orange-bottom-nav-surface': scheme.bottomNavSurface,
    '--orange-input-surface': scheme.inputSurface,
    '--orange-segmented-track': scheme.segmentedTrack,
    '--orange-segmented-pill': scheme.segmentedPill,
    '--orange-segmented-pill-border': scheme.segmentedPillBorder,
    '--orange-divider': scheme.divider,
    '--orange-hairline': scheme.hairline,
    '--orange-outline': scheme.outline,
    '--orange-primary': scheme.primary,
    '--orange-on-primary': scheme.onPrimary,
    '--orange-action-link': scheme.actionLink,
    '--orange-destructive': scheme.destructive,
    '--orange-on-destructive': scheme.onDestructive,
    '--orange-badge': scheme.badge,
    '--orange-focus-ring': scheme.focusRing,
    '--orange-text-primary': scheme.textPrimary,
    '--orange-text-toolbar': scheme.textToolbar,
    '--orange-text-secondary': scheme.textSecondary,
    '--orange-text-tertiary': scheme.textTertiary,
    '--orange-text-hint': scheme.textHint,
    '--orange-text-disabled': scheme.textDisabled,
    '--orange-surface-disabled': scheme.surfaceDisabled,
    '--orange-button-gray-fill': scheme.buttonGrayFill,
    '--orange-button-gray-text': scheme.buttonGrayText,
    '--orange-button-gray-hover': scheme.buttonGrayHover,
    '--orange-switch-track-off': scheme.switchTrackOff,
    '--orange-switch-track-on': scheme.switchTrackOn,
    '--orange-switch-ring-off': scheme.switchRingOff,
    '--orange-switch-ring-on': scheme.switchRingOn,
    '--orange-switch-thumb': scheme.switchThumb,
    '--orange-slider-track': scheme.sliderTrack,
    '--orange-slider-active': scheme.sliderActive,
    '--orange-slider-thumb': scheme.sliderThumb,
    '--orange-checkbox-frame': scheme.checkboxFrame,
    '--orange-nav-selection-pill': scheme.navSelectionPill,
    '--orange-nav-normal-text': scheme.navNormalText,
    '--orange-scrim': scheme.scrim,
    '--orange-banner-surface': scheme.bannerSurface,
    '--orange-toast-surface': scheme.toastSurface,
    '--orange-success': scheme.success,
    '--orange-on-success': scheme.onSuccess,
    '--orange-warning': scheme.warning,
    '--orange-on-warning': scheme.onWarning,
    '--orange-info': scheme.info,
    '--orange-on-info': scheme.onInfo,
    '--orange-hover-subtle': scheme.hoverSubtle,
    '--orange-hover-overlay': scheme.hoverOverlay,
    '--orange-detent-tick': scheme.detentTick,
    '--orange-thumb-border': scheme.thumbBorder,
    '--orange-scrollbar-thumb': scheme.scrollbarThumb,
  };
}
