export interface OrangeColorScheme {
  pageBackground: string;
  cardSurface: string;
  cardPressed: string;
  sheetSurface: string;
  dialogSurface: string;
  floatingSurface: string;
  bottomNavSurface: string;
  inputSurface: string;
  divider: string;
  primary: string;
  onPrimary: string;
  actionLink: string;
  destructive: string;
  badge: string;
  textPrimary: string;
  textToolbar: string;
  textSecondary: string;
  textTertiary: string;
  textHint: string;
  buttonGrayFill: string;
  buttonGrayText: string;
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
  warning: string;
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
    sheetSurface: '#F6F4F5',
    dialogSurface: '#FFFFFF',
    floatingSurface: '#FFFFFF',
    bottomNavSurface: '#FFFFFF',
    inputSurface: 'rgba(0, 0, 0, 0.05)',
    divider: 'rgba(0, 0, 0, 0.15)',
    primary: '#0F77FF',
    onPrimary: '#FFFFFF',
    actionLink: '#456FFF',
    destructive: '#FF3636',
    badge: '#F41222',
    textPrimary: 'rgba(0, 0, 0, 0.90)',
    textToolbar: '#000000',
    textSecondary: 'rgba(0, 0, 0, 0.47)',
    textTertiary: 'rgba(0, 0, 0, 0.30)',
    textHint: 'rgba(0, 0, 0, 0.20)',
    buttonGrayFill: 'rgba(0, 0, 0, 0.05)',
    buttonGrayText: 'rgba(0, 0, 0, 0.80)',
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
    warning: '#FF9500',
  };
}

export function darkOrangeColorScheme(): OrangeColorScheme {
  return {
    pageBackground: '#000000',
    cardSurface: '#202020',
    cardPressed: '#2E2E30',
    sheetSurface: '#1C1C1E',
    dialogSurface: '#282828',
    floatingSurface: '#333333',
    bottomNavSurface: '#282828',
    inputSurface: 'rgba(255, 255, 255, 0.15)',
    divider: 'rgba(255, 255, 255, 0.15)',
    primary: '#2785FF',
    onPrimary: '#FFFFFF',
    actionLink: '#5C81FF',
    destructive: '#FF4A4A',
    badge: '#F41222',
    textPrimary: 'rgba(255, 255, 255, 0.90)',
    textToolbar: 'rgba(255, 255, 255, 0.85)',
    textSecondary: 'rgba(255, 255, 255, 0.65)',
    textTertiary: 'rgba(255, 255, 255, 0.50)',
    textHint: 'rgba(255, 255, 255, 0.35)',
    buttonGrayFill: 'rgba(255, 255, 255, 0.12)',
    buttonGrayText: 'rgba(255, 255, 255, 0.95)',
    switchTrackOff: 'rgba(115, 115, 115, 0.72)',
    switchTrackOn: 'rgba(39, 133, 255, 0.30)',
    switchRingOff: '#737373',
    switchRingOn: '#2785FF',
    switchThumb: '#000000',
    sliderTrack: 'rgba(255, 255, 255, 0.15)',
    sliderActive: '#2785FF',
    sliderThumb: '#000000',
    checkboxFrame: 'rgba(255, 255, 255, 0.50)',
    navSelectionPill: 'rgba(224, 224, 224, 0.20)',
    navNormalText: 'rgba(255, 255, 255, 0.65)',
    scrim: 'rgba(0, 0, 0, 0.45)',
    bannerSurface: '#282828',
    toastSurface: '#171717',
    success: '#22C96B',
    warning: '#FFA41C',
  };
}

interface Rgb {
  r: number;
  g: number;
  b: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function parseHexToRgb(hex: string): Rgb {
  const clean = hex.trim().replace(/^#/, '');
  const expanded =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.slice(0, 6);
  const num = Number.parseInt(expanded, 16);
  if (Number.isNaN(num)) {
    return { r: 15 / 255, g: 119 / 255, b: 1 };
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

function normalizePrimaryForMode(seedRgb: Rgb, darkTheme: boolean): Rgb {
  const [h, s, l] = rgbToHsl(seedRgb);
  const saturation = s < 0.08 ? s : Math.max(s, 0.55);
  const lightness = darkTheme ? clamp(l, 0.52, 0.68) : clamp(l, 0.36, 0.52);
  return hslToRgb(h, saturation, lightness);
}

function shiftHueAndClamp(primaryRgb: Rgb, hueDelta: number, darkTheme: boolean): Rgb {
  const [h, s, l] = rgbToHsl(primaryRgb);
  const hue = (((h + hueDelta) % 360) + 360) % 360;
  const saturation = s < 0.08 ? s : clamp(s, 0.45, 0.85);
  const lightness = darkTheme ? clamp(l, 0.58, 0.72) : clamp(l, 0.42, 0.56);
  return hslToRgb(hue, saturation, lightness);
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

function accessibleOnColor(bg: Rgb): string {
  const bgLum = relativeLuminance(bg);
  const whiteContrast = contrastRatio(1, bgLum);
  const darkLum = relativeLuminance({ r: 10 / 255, g: 10 / 255, b: 10 / 255 });
  const darkContrast = contrastRatio(bgLum, darkLum);
  // Align with Android OrangeDynamicColor.kt: choose whichever ink has higher WCAG contrast ratio
  return darkContrast > whiteContrast ? '#0A0A0A' : '#FFFFFF';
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
  const primaryRgb = normalizePrimaryForMode(parseHexToRgb(seedColor), darkTheme);
  const primaryHex = rgbToHex(primaryRgb);
  const onPrimary = accessibleOnColor(primaryRgb);
  const actionLink = rgbToHex(shiftHueAndClamp(primaryRgb, 10, darkTheme));

  const pageBackground =
    tintSurfaces && !darkTheme ? lerpHex(base.pageBackground, primaryHex, 0.03) : base.pageBackground;
  const cardSurface =
    tintSurfaces && darkTheme ? lerpHex(base.cardSurface, primaryHex, 0.04) : base.cardSurface;
  const bannerSurface = tintSurfaces
    ? lerpHex(base.bannerSurface, primaryHex, darkTheme ? 0.06 : 0.04)
    : base.bannerSurface;

  return {
    ...base,
    pageBackground,
    cardSurface,
    bannerSurface,
    primary: primaryHex,
    onPrimary,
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
    '--orange-sheet-surface': scheme.sheetSurface,
    '--orange-dialog-surface': scheme.dialogSurface,
    '--orange-floating-surface': scheme.floatingSurface,
    '--orange-bottom-nav-surface': scheme.bottomNavSurface,
    '--orange-input-surface': scheme.inputSurface,
    '--orange-divider': scheme.divider,
    '--orange-primary': scheme.primary,
    '--orange-on-primary': scheme.onPrimary,
    '--orange-action-link': scheme.actionLink,
    '--orange-destructive': scheme.destructive,
    '--orange-badge': scheme.badge,
    '--orange-text-primary': scheme.textPrimary,
    '--orange-text-toolbar': scheme.textToolbar,
    '--orange-text-secondary': scheme.textSecondary,
    '--orange-text-tertiary': scheme.textTertiary,
    '--orange-text-hint': scheme.textHint,
    '--orange-button-gray-fill': scheme.buttonGrayFill,
    '--orange-button-gray-text': scheme.buttonGrayText,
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
    '--orange-warning': scheme.warning,
  };
}
