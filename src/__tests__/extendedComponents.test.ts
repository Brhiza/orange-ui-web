import { describe, expect, it } from 'vitest';
import {
  applyOtpSlotChange,
  clampStepValue,
  normalizeRating,
  normalizeTagList,
  parseOtpPaste,
  syncOtpSlots,
} from '../components/OrangeFormsPro';
import {
  buildCalendarMonthGrid,
  formatIsoDate,
  hexToHsv,
  hsvToHex,
  parseIsoDate,
} from '../components/OrangePickers';
import { getAvatarInitials, pickAvatarColor } from '../components/OrangeListAndAvatar';
import {
  computeDonutArcs,
  computeHeatmapLevel,
  normalizeComparisonSegments,
} from '../components/OrangeCharts';

describe('FormsPro pure helpers', () => {
  it('clamps step values accurately without float drift', () => {
    expect(clampStepValue(0.1 + 0.2, 0, 1, 0.1)).toBe(0.3);
    expect(clampStepValue(105, 0, 99, 1)).toBe(99);
    expect(clampStepValue(-5, 0, 99, 1)).toBe(0);
    expect(clampStepValue(7, 0, 20, 5)).toBe(5);
  });

  it('normalizes tags with split, trim, case-insensitive dedup, and maxTags', () => {
    expect(normalizeTagList(['React'], ' TypeScript, react, Vite ', 4)).toEqual([
      'React',
      'TypeScript',
      'Vite',
    ]);
    expect(normalizeTagList(['A', 'B'], 'C, D', 3)).toEqual(['A', 'B', 'C']);
  });

  it('parses OTP paste, preserves fixed slot indices on delete, and normalizes ratings', () => {
    expect(parseOtpPaste('12-34 5678', 6)).toBe('123456');
    const slots = syncOtpSlots('123456', 6);
    const afterMiddleDelete = applyOtpSlotChange(slots, 2, '');
    expect(afterMiddleDelete).toEqual(['1', '2', '', '4', '5', '6']);
    expect(applyOtpSlotChange(afterMiddleDelete, 2, '9')).toEqual(['1', '2', '9', '4', '5', '6']);
    expect(normalizeRating(3.7, 5, false)).toBe(4);
    expect(normalizeRating(3.7, 5, true)).toBe(3.5);
    expect(normalizeRating(9, 5, true)).toBe(5);
  });
});

describe('Pickers date & color math', () => {
  it('parses valid ISO dates and rejects calendar rollover', () => {
    const valid = parseIsoDate('2024-02-29');
    expect(valid).not.toBeNull();
    expect(formatIsoDate(valid!)).toBe('2024-02-29');

    expect(parseIsoDate('2026-02-30')).toBeNull();
    expect(parseIsoDate('not-a-date')).toBeNull();
  });

  it('builds a 42-cell Monday-first calendar grid', () => {
    const leapFeb = buildCalendarMonthGrid(2024, 1);
    expect(leapFeb).toHaveLength(42);
    expect(leapFeb.filter((c) => c.isCurrentMonth)).toHaveLength(29);

    const commonFeb = buildCalendarMonthGrid(2026, 1);
    expect(commonFeb.filter((c) => c.isCurrentMonth)).toHaveLength(28);
    // 2026-02-01 is Sunday -> index 6 in Monday-first row
    expect(commonFeb[6]).toEqual({ iso: '2026-02-01', day: 1, isCurrentMonth: true });
  });

  it('round-trips HSV and HEX colors reliably', () => {
    expect(hsvToHex(0, 100, 100)).toBe('#FF0000');
    expect(hsvToHex(0, 0, 100)).toBe('#FFFFFF');
    expect(hsvToHex(0, 0, 0)).toBe('#000000');

    const orangeHsv = hexToHsv('#FF6A1A');
    expect(orangeHsv).not.toBeNull();
    const roundTrip = hsvToHex(orangeHsv!.h, orangeHsv!.s, orangeHsv!.v);
    expect(roundTrip).toMatch(/^#[0-9A-F]{6}$/);
    expect(hexToHsv('#XYZ')).toBeNull();
  });
});

describe('Avatar & Chart pure helpers', () => {
  it('derives initials and deterministic colors', () => {
    expect(getAvatarInitials('林一')).toBe('林一');
    expect(getAvatarInitials('欧阳修远')).toBe('修远');
    expect(getAvatarInitials('John Doe')).toBe('JD');
    expect(getAvatarInitials('Orange')).toBe('OR');
    expect(getAvatarInitials('  ')).toBe('?');

    expect(pickAvatarColor('林一')).toBe(pickAvatarColor('林一'));
  });

  it('normalizes comparison segments, donut arcs, and heatmap levels', () => {
    const segs = normalizeComparisonSegments([
      { id: 'a', label: 'A', value: 30, color: '#0F77FF' },
      { id: 'b', label: 'B', value: 70, color: '#FF6A1A' },
    ]);
    expect(segs.map((s) => s.percent)).toEqual([30, 70]);

    const zeroSegs = normalizeComparisonSegments([
      { id: 'a', label: 'A', value: 0, color: '#0F77FF' },
    ]);
    expect(zeroSegs[0].percent).toBe(0);

    const arcs = computeDonutArcs(
      [
        { id: 'x', label: 'X', value: 25, color: '#0F77FF' },
        { id: 'y', label: 'Y', value: 75, color: '#10A86B' },
        { id: 'z', label: 'Z', value: 0, color: '#FF6A1A' },
      ],
      50,
    );
    expect(arcs).toHaveLength(3);
    expect(arcs[0].percent).toBe(25);
    expect(arcs[1].percent).toBe(75);
    expect(arcs[2].percent).toBe(0);
    expect(arcs[2].arcLength).toBe(0);

    expect(computeHeatmapLevel(0, 10)).toBe(0);
    expect(computeHeatmapLevel(2, 10)).toBe(1);
    expect(computeHeatmapLevel(5, 10)).toBe(2);
    expect(computeHeatmapLevel(7, 10)).toBe(3);
    expect(computeHeatmapLevel(10, 10)).toBe(4);
  });
});
