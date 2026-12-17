// @ts-expect-error Vitest runs in Node where node:fs is available without @types/node
import { readFileSync } from 'node:fs';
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
  });
});

describe('orange.css Tailwind v4 cascade layer hygiene', () => {
  it('wraps base elements in @layer base, dialog styles in @layer components, and guards closed dialogs', () => {
    const css = readFileSync(new URL('../styles/orange.css', import.meta.url), 'utf8');
    expect(css).toContain('@layer base');
    expect(css).toContain('@layer components');
    const layerCompIdx = css.indexOf('@layer components');
    const dialogIdx = css.indexOf('dialog.orange-dialog {');
    const sheetIdx = css.indexOf('dialog.orange-sheet {');
    expect(layerCompIdx).toBeGreaterThan(-1);
    expect(dialogIdx).toBeGreaterThan(layerCompIdx);
    expect(sheetIdx).toBeGreaterThan(layerCompIdx);
    expect(css).toContain('dialog.orange-dialog:not([open])');
    expect(css).toContain('dialog.orange-sheet:not([open])');
    expect(css).toContain('dialog.orange-action-sheet:not([open])');
  });
});
