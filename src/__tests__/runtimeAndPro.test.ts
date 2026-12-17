import { describe, expect, it } from 'vitest';
import { buildPaginationItems } from '../components/OrangeDataDisplay';
import { resolveAdaptiveColumnCount } from '../navigation/OrangeResponsiveLayout';
import { detectOrangeRuntime, formatShortcut } from '../theme/useOrangeRuntime';
import { classifyOrangeWindow } from '../theme/useOrangeWindow';

describe('Runtime detection & OS shortcut formatting', () => {
  it('formats Mod shortcuts for macOS and Windows/Linux', () => {
    expect(formatShortcut('Mod+K', 'macos')).toBe('⌘K');
    expect(formatShortcut('Mod+Shift+P', 'macos')).toBe('⌘⇧P');
    expect(formatShortcut('Mod+K', 'windows')).toBe('Ctrl+K');
    expect(formatShortcut('Mod+Alt+I', 'linux')).toBe('Ctrl+Alt+I');
  });

  it('detects Wails, MyGo, PWA, and Browser runtimes cleanly', () => {
    const wails = detectOrangeRuntime({
      hasWails: true,
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0)',
    });
    expect(wails.kind).toBe('wails');
    expect(wails.os).toBe('macos');
    expect(wails.isDesktopShell).toBe(true);

    const mygo = detectOrangeRuntime({
      hasMyGo: true,
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
    });
    expect(mygo.kind).toBe('mygo');
    expect(mygo.os).toBe('windows');
    expect(mygo.isDesktopShell).toBe(true);

    const pwa = detectOrangeRuntime({
      isStandalonePwa: true,
      isCoarsePointer: true,
      userAgent: 'Mozilla/5.0 (Linux; Android 15; V2337A)',
    });
    expect(pwa.kind).toBe('pwa');
    expect(pwa.os).toBe('android');
    expect(pwa.pointer).toBe('coarse');
    expect(pwa.isDesktopShell).toBe(false);

    const browser = detectOrangeRuntime({ userAgent: 'Mozilla/5.0 (X11; Linux x86_64)' });
    expect(browser.kind).toBe('browser');
    expect(browser.os).toBe('linux');
  });
});

describe('Ultrawide 3-pane & pagination helpers', () => {
  it('classifies >= 1440px as ultrawide with 3-pane and 4-column support', () => {
    const uw = classifyOrangeWindow(1600, 900);
    expect(uw.formFactor).toBe('ultrawide');
    expect(uw.isUltrawide).toBe(true);
    expect(uw.useThreePaneLayout).toBe(true);
    expect(resolveAdaptiveColumnCount('ultrawide')).toBe(4);

    const desk = classifyOrangeWindow(1280, 800);
    expect(desk.formFactor).toBe('desktop');
    expect(desk.isUltrawide).toBe(false);
    expect(desk.useThreePaneLayout).toBe(false);
  });

  it('builds compact pagination tokens with ellipsis for large page counts', () => {
    expect(buildPaginationItems(1, 3)).toEqual([1, 2, 3]);
    expect(buildPaginationItems(5, 10)).toEqual([1, 'ellipsis', 4, 5, 6, 'ellipsis', 10]);
  });
});
