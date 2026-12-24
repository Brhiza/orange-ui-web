import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import tokens from '../../tokens/orange-tokens.json';

describe('orange-tokens.json completeness', () => {
  it('includes matching light/dark palettes, glass L0–L5, spacing, and breakpoints', () => {
    const lightKeys = Object.keys(tokens.colors.light).sort();
    const darkKeys = Object.keys(tokens.colors.dark).sort();
    expect(lightKeys).toEqual(darkKeys);
    expect(lightKeys.length).toBeGreaterThanOrEqual(36);

    expect(Object.keys(tokens.glass)).toEqual(['L0', 'L1', 'L2', 'L3', 'L4', 'L5']);
    expect(tokens.breakpoints).toEqual({
      compactMax: 599,
      mediumMax: 899,
      expandedMin: 840,
      permanentSidebarMin: 900,
      ultrawideMin: 1440,
    });
    expect(tokens.spacing.sidebarCollapsedWidth).toBe(68);
    expect(tokens.spacing.permanentSidebarWidth).toBe(224);
    expect(tokens.spacing.twoPaneLeftMaxWidth).toBe(360);
    // L3 light glass surface stays bright enough for dark text readability
    expect(tokens.glass.L3.lightBg).toContain('232');
  });
});

describe('orange CSS architecture & compiled dist artifacts', () => {
  it('wraps base rules in zero-specificity :where() and keeps dark tokens on [data-orange-theme="dark"]', () => {
    const tokensCss = readFileSync(new URL('../styles/tokens.css', import.meta.url), 'utf8');
    expect(tokensCss).not.toContain('@import "tailwindcss"');
    expect(tokensCss).toContain('@layer base');
    expect(tokensCss).toContain(':where(html)');
    expect(tokensCss).toContain(':where(body)');
    expect(tokensCss).toContain('[data-orange-theme="dark"]');
    expect(tokensCss).toContain('[data-orange-theme="light"]');
    expect(tokensCss).toContain('@layer components');
    expect(tokensCss).toContain('dialog.orange-dialog:not([open])');
    expect(tokensCss).toContain('dialog.orange-sheet:not([open])');
    expect(tokensCss).toContain('dialog.orange-action-sheet:not([open])');
    expect(tokensCss).toContain('html:has(dialog.orange-dialog:modal');
    expect(tokensCss).toContain('.orange-toast-layer');
    expect(tokensCss).toContain('.orange-hue-slider');
    expect(tokensCss).toContain('--orange-control-h-md');
    expect(tokensCss).toContain('touch-action: manipulation');
    expect(tokensCss).toContain('.orange-hit-expand');
    expect(tokensCss).toContain('width: max(100%, var(--orange-target-min, 44px))');
    expect(tokensCss).toContain('--orange-focus-ring: var(--orange-primary)');
    expect(tokensCss).toContain('--orange-on-success: #06210f');
    expect(tokensCss).toContain('--orange-sidebar-item-h: 44px');
    expect(tokensCss).toContain('prefers-contrast: more');
    expect(tokensCss).toContain('.orange-glass-off');
    expect(tokensCss).toContain('@supports not ((backdrop-filter: blur(1px))');
    expect(tokensCss).toContain('scrollbar-gutter: stable');
    expect(tokensCss).toContain('.orange-no-scrollbar');
    expect(tokensCss).toContain('@starting-style');
    expect(tokensCss).toContain('orange-command-palette');
    // Standard backdrop-filter must follow -webkit-backdrop-filter so css minifiers retain both
    const glassIdx = tokensCss.indexOf('.orange-glass-l0,');
    const glassSlice = tokensCss.slice(glassIdx, glassIdx + 400);
    expect(glassSlice.indexOf('-webkit-backdrop-filter:')).toBeLessThan(
      glassSlice.indexOf('\n    backdrop-filter:'),
    );
  });

  it('compiles dist/styles.css with both backdrop-filter prefixes, de-prioritized theme layer, and zero dark:* collisions', () => {
    const distStylesUrl = new URL('../../dist/styles.css', import.meta.url);
    if (!existsSync(distStylesUrl) && !process.env.CI) return;
    const compiled = readFileSync(distStylesUrl, 'utf8');
    expect(compiled).toContain('@layer theme{:where(:root,:host){');
    expect(compiled).toContain('-webkit-backdrop-filter:blur(');
    expect(/[^-]backdrop-filter:blur\(/.test(compiled)).toBe(true);
    expect(compiled).not.toContain('.dark\\:');
    expect(compiled).not.toContain('@media (prefers-reduced-motion:reduce){*,');
    expect(compiled).toContain('orange-toast-layer');
    expect(compiled).toContain('orange-hit-expand');
    expect(compiled).toContain('orange-command-palette');
    expect(compiled).toContain('starting-style');

    const distTokens = readFileSync(new URL('../../dist/tokens.css', import.meta.url), 'utf8');
    expect(distTokens).not.toContain('tailwindcss');
    expect(distTokens).not.toContain('::file-selector-button');
    // Minified tokens.css stays compact
    expect(distTokens.length).toBeLessThan(28000);

    // Ensure source(none) prevented demo/test utility classes leaking into dist/styles.css
    expect(compiled).not.toContain('max-w-\\[1440px\\]');
    expect(compiled).toContain('.orange-container-inline');
    expect(compiled).toContain('--orange-overlay-inset-left');

    // Compiled zero-Preflight stylesheet for host sites without Tailwind
    const noPreflightUrl = new URL('../../dist/styles-no-preflight.css', import.meta.url);
    expect(existsSync(noPreflightUrl)).toBe(true);
    const noPreflight = readFileSync(noPreflightUrl, 'utf8');
    expect(noPreflight).toContain('@layer theme{:where(:root,:host){');
    expect(noPreflight).toContain('-webkit-backdrop-filter:blur(');
    expect(/[^-]backdrop-filter:blur\(/.test(noPreflight)).toBe(true);
    expect(noPreflight).not.toContain('::file-selector-button');
    expect(noPreflight).not.toContain('.dark\\:');

    // Modular preserveModules output for consumer tree-shaking
    expect(existsSync(new URL('../../dist/components/OrangeButton.js', import.meta.url))).toBe(true);
    expect(existsSync(new URL('../../dist/theme/OrangeLocaleContext.js', import.meta.url))).toBe(true);
    expect(existsSync(new URL('../../dist/components/useFoldSafeOverlay.js', import.meta.url))).toBe(true);
    expect(existsSync(new URL('../../dist/components/OrangeField.js', import.meta.url))).toBe(true);
    expect(existsSync(new URL('../../dist/navigation/OrangeFoldStageLayout.js', import.meta.url))).toBe(true);
  });
});
