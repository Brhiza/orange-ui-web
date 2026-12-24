import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { cn } from './cn.js';
import { ORANGE_SEED_PRESETS } from '../theme/colorScheme.js';
import { DEFAULT_ORANGE_LOCALE, useOrangeLocale } from '../theme/OrangeLocaleContext.js';
import { useOrangeWindow } from '../theme/useOrangeWindow.js';
import { OrangePopover } from './OrangeMenus.js';
import { OrangeSheet } from './OrangeDialog.js';
import { useFoldSafeOverlay } from './useFoldSafeOverlay.js';
import { useControllableState } from './useControllableState.js';
import { useOrangeField } from './OrangeField.js';

export interface OrangeDateRange {
  start: string | null;
  end: string | null;
}

export interface OrangeCalendarCell {
  iso: string;
  day: number;
  isCurrentMonth: boolean;
}

export function formatIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseIsoDate(iso: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const d = new Date(year, month, day);
  if (d.getFullYear() !== year || d.getMonth() !== month || d.getDate() !== day) {
    return null;
  }
  return d;
}

export function buildCalendarMonthGrid(year: number, monthIndex: number): OrangeCalendarCell[] {
  const firstDay = new Date(year, monthIndex, 1);
  // Monday = 0 .. Sunday = 6
  const startOffset = (firstDay.getDay() + 6) % 7;
  const gridStart = new Date(year, monthIndex, 1 - startOffset);

  const cells: OrangeCalendarCell[] = [];
  for (let i = 0; i < 42; i++) {
    const cur = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
    cells.push({
      iso: formatIsoDate(cur),
      day: cur.getDate(),
      isCurrentMonth: cur.getFullYear() === year && cur.getMonth() === monthIndex,
    });
  }
  return cells;
}

export function hsvToHex(h: number, s: number, v: number): string {
  const hue = Number.isFinite(h) ? ((h % 360) + 360) % 360 : 0;
  const sat = Number.isFinite(s) ? Math.min(100, Math.max(0, s)) / 100 : 0;
  const val = Number.isFinite(v) ? Math.min(100, Math.max(0, v)) / 100 : 0;
  const c = val * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = val - c;
  let r1 = 0;
  let g1 = 0;
  let b1 = 0;
  if (hue < 60) [r1, g1, b1] = [c, x, 0];
  else if (hue < 120) [r1, g1, b1] = [x, c, 0];
  else if (hue < 180) [r1, g1, b1] = [0, c, x];
  else if (hue < 240) [r1, g1, b1] = [0, x, c];
  else if (hue < 300) [r1, g1, b1] = [x, 0, c];
  else [r1, g1, b1] = [c, 0, x];

  const toHex = (n: number) =>
    Math.round((n + m) * 255)
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();
  return `#${toHex(r1)}${toHex(g1)}${toHex(b1)}`;
}

export function hexToHsv(hex: string): { h: number; s: number; v: number } | null {
  const raw = hex.trim().replace(/^#/, '');
  const clean =
    /^[0-9a-fA-F]{3}$/.test(raw)
      ? raw
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : raw;
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  const r = Number.parseInt(clean.slice(0, 2), 16) / 255;
  const g = Number.parseInt(clean.slice(2, 4), 16) / 255;
  const b = Number.parseInt(clean.slice(4, 6), 16) / 255;
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  const delta = maxC - minC;
  let h = 0;
  if (delta !== 0) {
    if (maxC === r) h = 60 * (((g - b) / delta) % 6);
    else if (maxC === g) h = 60 * ((b - r) / delta + 2);
    else h = 60 * ((r - g) / delta + 4);
  }
  const s = maxC === 0 ? 0 : (delta / maxC) * 100;
  const v = maxC * 100;
  return {
    h: Math.round((h + 360) % 360),
    s: Math.round(s),
    v: Math.round(v),
  };
}

function normalizeHex(hex: string): string | null {
  const raw = hex.trim().replace(/^#/, '');
  const clean =
    /^[0-9a-fA-F]{3}$/.test(raw)
      ? raw
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : raw;
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return `#${clean.toUpperCase()}`;
}

function hexToHsvFloat(hex: string): { h: number; s: number; v: number } | null {
  const normalized = normalizeHex(hex);
  if (!normalized) return null;
  const clean = normalized.slice(1);
  const r = Number.parseInt(clean.slice(0, 2), 16) / 255;
  const g = Number.parseInt(clean.slice(2, 4), 16) / 255;
  const b = Number.parseInt(clean.slice(4, 6), 16) / 255;
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  const delta = maxC - minC;
  let h = 0;
  if (delta !== 0) {
    if (maxC === r) h = 60 * (((g - b) / delta) % 6);
    else if (maxC === g) h = 60 * ((b - r) / delta + 2);
    else h = 60 * ((r - g) / delta + 4);
  }
  const s = maxC === 0 ? 0 : (delta / maxC) * 100;
  const v = maxC * 100;
  return {
    h: (h + 360) % 360,
    s,
    v,
  };
}

function normalizeDateRange(range?: OrangeDateRange): OrangeDateRange {
  const rawStart = range?.start ?? null;
  const rawEnd = range?.end ?? null;
  if (!rawStart || !rawEnd) return { start: rawStart, end: rawEnd };
  const startDate = parseIsoDate(rawStart);
  const endDate = parseIsoDate(rawEnd);
  if (startDate && endDate && startDate.getTime() > endDate.getTime()) {
    return { start: rawEnd, end: rawStart };
  }
  return rawStart > rawEnd ? { start: rawEnd, end: rawStart } : { start: rawStart, end: rawEnd };
}

function shiftIsoDays(iso: string, deltaDays: number): string {
  const parsed = parseIsoDate(iso) ?? new Date();
  const next = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate() + deltaDays);
  return formatIsoDate(next);
}

function shiftIsoMonths(iso: string, deltaMonths: number): string {
  const parsed = parseIsoDate(iso) ?? new Date();
  const targetYear = parsed.getFullYear();
  const targetMonth = parsed.getMonth() + deltaMonths;
  const firstOfTarget = new Date(targetYear, targetMonth, 1);
  const lastDay = new Date(firstOfTarget.getFullYear(), firstOfTarget.getMonth() + 1, 0).getDate();
  return formatIsoDate(
    new Date(firstOfTarget.getFullYear(), firstOfTarget.getMonth(), Math.min(parsed.getDate(), lastDay)),
  );
}

export interface OrangeCalendarProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange'> {
  mode?: 'single' | 'range';
  value?: string | null;
  onChange?: (iso: string) => void;
  rangeValue?: OrangeDateRange;
  onRangeChange?: (range: OrangeDateRange) => void;
  markedDates?: string[];
  minDate?: string;
  maxDate?: string;
  showTodayButton?: boolean;
  months?: 1 | 2 | 'auto';
}

export const OrangeCalendar = /*#__PURE__*/ React.forwardRef<HTMLDivElement, OrangeCalendarProps>(
  (
    {
      mode = 'single',
      value,
      onChange,
      rangeValue,
      onRangeChange,
      markedDates = [],
      minDate,
      maxDate,
      showTodayButton = true,
      months = 1,
      className,
      ...props
    },
    forwardedRef,
  ) => {
    const locale = useOrangeLocale();
    const foldLayout = useFoldSafeOverlay({ strategy: 'auto', enabled: true });
    const rootRef = useRef<HTMLDivElement | null>(null);
    const [measuredWidth, setMeasuredWidth] = useState(0);
    const activeTargetIso = mode === 'single' ? value : rangeValue?.start;
    const initialDate = (activeTargetIso ? parseIsoDate(activeTargetIso) : null) ?? new Date();

    const [cursor, setCursor] = useState(() => ({
      year: initialDate.getFullYear(),
      month: initialDate.getMonth(),
    }));
    const [todayIso, setTodayIso] = useState(() => formatIsoDate(new Date()));
    const [focusedIso, setFocusedIso] = useState<string | null>(() => activeTargetIso ?? null);
    const dayButtonRefs = useRef<Map<string, HTMLButtonElement | null>>(new Map());
    const pendingFocusIsoRef = useRef<string | null>(null);

    const setRootRef = (el: HTMLDivElement | null) => {
      rootRef.current = el;
      if (typeof forwardedRef === 'function') forwardedRef(el);
      else if (forwardedRef) forwardedRef.current = el;
    };

    useEffect(() => {
      if (months !== 'auto') return;
      const el = rootRef.current;
      if (!el) return;
      const update = () => {
        const w = el.getBoundingClientRect().width;
        if (w > 0) setMeasuredWidth(Math.round(w));
      };
      update();
      if (typeof ResizeObserver === 'undefined') return;
      const ro = new ResizeObserver((entries) => {
        const w = entries[0]?.contentRect.width ?? 0;
        if (w > 0) setMeasuredWidth(Math.round(w));
      });
      ro.observe(el);
      return () => ro.disconnect();
    }, [months]);

    const effectiveMonths: 1 | 2 =
      months === 2
        ? 2
        : months === 1
          ? 1
          : (measuredWidth > 0 ? measuredWidth : foldLayout.availWidth) >= 620
            ? 2
            : 1;

    const displayedMonths = useMemo(() => {
      if (effectiveMonths === 1) return [{ year: cursor.year, month: cursor.month }];
      const next = new Date(cursor.year, cursor.month + 1, 1);
      return [
        { year: cursor.year, month: cursor.month },
        { year: next.getFullYear(), month: next.getMonth() },
      ];
    }, [cursor.year, cursor.month, effectiveMonths]);

    // Refresh todayIso across midnight and when tab becomes visible again
    useEffect(() => {
      if (typeof window === 'undefined') return;
      let timer: number | null = null;
      const syncToday = () => {
        const now = new Date();
        const nextIso = formatIsoDate(now);
        setTodayIso((prev) => (prev === nextIso ? prev : nextIso));
        const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
        const ms = Math.max(1000, nextMidnight.getTime() - now.getTime() + 50);
        if (timer !== null) window.clearTimeout(timer);
        timer = window.setTimeout(syncToday, ms);
      };
      syncToday();
      const onVisibility = () => {
        if (document.visibilityState === 'visible') syncToday();
      };
      document.addEventListener('visibilitychange', onVisibility);
      return () => {
        if (timer !== null) window.clearTimeout(timer);
        document.removeEventListener('visibilitychange', onVisibility);
      };
    }, []);

    useEffect(() => {
      if (!activeTargetIso) return;
      const parsed = parseIsoDate(activeTargetIso);
      if (!parsed) return;
      setCursor((prev) => {
        const nextDate = new Date(prev.year, prev.month + 1, 1);
        const inPrimary = prev.year === parsed.getFullYear() && prev.month === parsed.getMonth();
        const inSecondary =
          effectiveMonths === 2 &&
          nextDate.getFullYear() === parsed.getFullYear() &&
          nextDate.getMonth() === parsed.getMonth();
        return inPrimary || inSecondary
          ? prev
          : { year: parsed.getFullYear(), month: parsed.getMonth() };
      });
      setFocusedIso(activeTargetIso);
    }, [activeTargetIso, effectiveMonths]);

    const minDateMs = useMemo(() => (minDate ? (parseIsoDate(minDate)?.getTime() ?? null) : null), [minDate]);
    const maxDateMs = useMemo(() => (maxDate ? (parseIsoDate(maxDate)?.getTime() ?? null) : null), [maxDate]);
    const isOutOfBounds = (iso: string): boolean => {
      const d = parseIsoDate(iso);
      if (!d) return false;
      const t = d.getTime();
      if (minDateMs !== null && t < minDateMs) return true;
      if (maxDateMs !== null && t > maxDateMs) return true;
      return false;
    };

    const markedSet = useMemo(() => new Set(markedDates), [markedDates]);
    const monthGrids = useMemo(
      () =>
        displayedMonths.map((m) => {
          const cells = buildCalendarMonthGrid(m.year, m.month);
          const weeks: OrangeCalendarCell[][] = [];
          for (let i = 0; i < cells.length; i += 7) {
            weeks.push(cells.slice(i, i + 7));
          }
          return { year: m.year, month: m.month, cells, weeks };
        }),
      [displayedMonths],
    );

    useEffect(() => {
      const pending = pendingFocusIsoRef.current;
      if (!pending) return;
      const btn = dayButtonRefs.current.get(pending);
      if (btn) {
        pendingFocusIsoRef.current = null;
        btn.focus();
      }
    }, [monthGrids, focusedIso]);

    const { start: normStart, end: normEnd } = normalizeDateRange(rangeValue);
    const normStartMs = normStart ? (parseIsoDate(normStart)?.getTime() ?? null) : null;
    const normEndMs = normEnd ? (parseIsoDate(normEnd)?.getTime() ?? null) : null;

    const shiftMonth = (delta: number) => {
      const next = new Date(cursor.year, cursor.month + delta, 1);
      setCursor({ year: next.getFullYear(), month: next.getMonth() });
    };

    const todayDisabled = isOutOfBounds(todayIso);

    const handleDayClick = (iso: string) => {
      if (isOutOfBounds(iso)) return;
      setFocusedIso(iso);
      if (mode === 'single') {
        onChange?.(iso);
        return;
      }
      const clickedDate = parseIsoDate(iso);
      const startDate = normStart ? parseIsoDate(normStart) : null;
      if (!normStart || (normStart && normEnd)) {
        onRangeChange?.({ start: iso, end: null });
      } else if (clickedDate && startDate ? clickedDate.getTime() < startDate.getTime() : iso < normStart) {
        onRangeChange?.({ start: iso, end: normStart });
      } else {
        onRangeChange?.({ start: normStart, end: iso });
      }
    };

    const moveFocusTo = (targetIso: string) => {
      const parsed = parseIsoDate(targetIso);
      if (!parsed) return;
      const t = parsed.getTime();
      let clampedIso = targetIso;
      if (minDateMs !== null && t < minDateMs && minDate) clampedIso = minDate;
      if (maxDateMs !== null && t > maxDateMs && maxDate) clampedIso = maxDate;
      const clampedDate = parseIsoDate(clampedIso);
      if (!clampedDate) return;
      setFocusedIso(clampedIso);
      pendingFocusIsoRef.current = clampedIso;
      const alreadyVisible = displayedMonths.some(
        (m) => m.year === clampedDate.getFullYear() && m.month === clampedDate.getMonth(),
      );
      if (!alreadyVisible) {
        setCursor({ year: clampedDate.getFullYear(), month: clampedDate.getMonth() });
      } else {
        const btn = dayButtonRefs.current.get(clampedIso);
        if (btn) {
          pendingFocusIsoRef.current = null;
          btn.focus();
        }
      }
    };

    const handleGridKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, iso: string) => {
      const parsed = parseIsoDate(iso);
      if (!parsed) return;
      const weekdayOffset = (parsed.getDay() + 6) % 7;
      let target: string | null = null;
      if (e.key === 'ArrowLeft') target = shiftIsoDays(iso, -1);
      else if (e.key === 'ArrowRight') target = shiftIsoDays(iso, 1);
      else if (e.key === 'ArrowUp') target = shiftIsoDays(iso, -7);
      else if (e.key === 'ArrowDown') target = shiftIsoDays(iso, 7);
      else if (e.key === 'Home') target = shiftIsoDays(iso, -weekdayOffset);
      else if (e.key === 'End') target = shiftIsoDays(iso, 6 - weekdayOffset);
      else if (e.key === 'PageUp') target = shiftIsoMonths(iso, e.shiftKey ? -12 : -1);
      else if (e.key === 'PageDown') target = shiftIsoMonths(iso, e.shiftKey ? 12 : 1);
      if (target) {
        e.preventDefault();
        moveFocusTo(target);
      }
    };

    const renderMonthPanel = (
      panel: { year: number; month: number; cells: OrangeCalendarCell[]; weeks: OrangeCalendarCell[][] },
      panelIdx: number,
      totalPanels: number,
    ) => {
      const monthTitle = locale.calendar.monthTitle(panel.year, panel.month + 1);
      const enabledCells = panel.cells.filter((c) => !isOutOfBounds(c.iso));
      const focusedInPanel = focusedIso
        ? enabledCells.some((c) => c.iso === focusedIso && c.isCurrentMonth)
        : false;
      const activeInPanel = activeTargetIso
        ? enabledCells.some((c) => c.iso === activeTargetIso && c.isCurrentMonth)
        : false;
      const tabbableIso =
        (focusedInPanel ? focusedIso : null) ??
        (activeInPanel ? activeTargetIso : null) ??
        (panelIdx === 0
          ? (enabledCells.some((c) => c.iso === todayIso) ? todayIso : null) ??
            enabledCells.find((c) => c.isCurrentMonth)?.iso ??
            enabledCells[0]?.iso ??
            null
          : null);

      return (
        <div key={`${panel.year}-${panel.month}`} className="flex min-w-0 flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            {panelIdx === 0 ? (
              <button
                type="button"
                aria-label={locale.calendar.prevMonth}
                onClick={() => shiftMonth(-1)}
                className="orange-hit-expand orange-press-toolbar flex h-8 w-8 items-center justify-center rounded-full bg-[var(--orange-button-gray-fill)] text-[var(--orange-text-secondary)] hover:text-[var(--orange-text-primary)]"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : (
              <span className="h-8 w-8 shrink-0" aria-hidden="true" />
            )}
            <div className="flex items-center gap-2">
              <span className="text-[14px] font-semibold tabular-nums text-[var(--orange-text-primary)]">
                {monthTitle}
              </span>
              {showTodayButton && panelIdx === 0 && (
                <button
                  type="button"
                  disabled={todayDisabled}
                  onClick={() => {
                    const now = new Date();
                    const nowIso = formatIsoDate(now);
                    setTodayIso(nowIso);
                    setCursor({ year: now.getFullYear(), month: now.getMonth() });
                    setFocusedIso(nowIso);
                    if (mode === 'single') onChange?.(nowIso);
                  }}
                  className="orange-hit-expand rounded-full bg-[var(--orange-button-gray-fill)] px-2 py-0.5 text-[11px] font-medium text-[var(--orange-primary)] hover:bg-[var(--orange-primary)]/12 disabled:pointer-events-none disabled:opacity-40"
                >
                  {locale.calendar.today}
                </button>
              )}
            </div>
            {panelIdx === totalPanels - 1 ? (
              <button
                type="button"
                aria-label={locale.calendar.nextMonth}
                onClick={() => shiftMonth(1)}
                className="orange-hit-expand orange-press-toolbar flex h-8 w-8 items-center justify-center rounded-full bg-[var(--orange-button-gray-fill)] text-[var(--orange-text-secondary)] hover:text-[var(--orange-text-primary)]"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : (
              <span className="h-8 w-8 shrink-0" aria-hidden="true" />
            )}
          </div>

          <div role="grid" aria-label={monthTitle} className="flex flex-col gap-1">
            <div
              role="row"
              className="grid grid-cols-7 text-center text-[11px] font-medium text-[var(--orange-text-tertiary)]"
            >
              {locale.calendar.weekdays.map((w) => (
                <span key={w} role="columnheader" className="py-1">
                  {w}
                </span>
              ))}
            </div>

            {panel.weeks.map((week, weekIdx) => (
              <div key={weekIdx} role="row" className="grid grid-cols-7 gap-y-1">
                {week.map((cell) => {
                  const disabled = isOutOfBounds(cell.iso);
                  const cellDateMs = parseIsoDate(cell.iso)?.getTime() ?? null;
                  const isSingleSelected = mode === 'single' && value === cell.iso;
                  const isRangeEdge =
                    mode === 'range' && (cell.iso === normStart || cell.iso === normEnd);
                  const inRange =
                    mode === 'range' &&
                    normStartMs !== null &&
                    normEndMs !== null &&
                    cellDateMs !== null &&
                    cellDateMs > normStartMs &&
                    cellDateMs < normEndMs;
                  const isSelected = isSingleSelected || isRangeEdge;
                  const isToday = cell.iso === todayIso;
                  const hasMark = markedSet.has(cell.iso);

                  return (
                    <div
                      key={cell.iso}
                      role="gridcell"
                      aria-selected={isSelected}
                      className={cn(
                        'flex justify-center',
                        inRange && cell.isCurrentMonth && 'bg-[var(--orange-primary)]/14',
                      )}
                    >
                      <button
                        ref={(el) => {
                          if (cell.isCurrentMonth || totalPanels === 1) {
                            if (el) dayButtonRefs.current.set(cell.iso, el);
                            else dayButtonRefs.current.delete(cell.iso);
                          }
                        }}
                        type="button"
                        disabled={disabled}
                        tabIndex={disabled ? -1 : cell.iso === tabbableIso ? 0 : -1}
                        aria-label={cell.iso}
                        onFocus={() => setFocusedIso(cell.iso)}
                        onKeyDown={(e) => handleGridKeyDown(e, cell.iso)}
                        onClick={() => handleDayClick(cell.iso)}
                        className={cn(
                          'orange-hit-expand relative flex h-9 w-full flex-col items-center justify-center rounded-[10px] text-[13px] tabular-nums transition-colors',
                          'disabled:pointer-events-none disabled:opacity-30',
                          inRange && cell.isCurrentMonth && 'rounded-none text-[var(--orange-primary)]',
                          isSelected
                            ? 'bg-[var(--orange-primary)] font-semibold text-[var(--orange-on-primary)]'
                            : cell.isCurrentMonth
                              ? 'text-[var(--orange-text-primary)] hover:bg-[var(--orange-button-gray-fill)]'
                              : 'text-[var(--orange-text-tertiary)] hover:bg-[var(--orange-button-gray-fill)]',
                          isToday && !isSelected && 'ring-1 ring-inset ring-[var(--orange-primary)]/60',
                        )}
                      >
                        <span>{cell.day}</span>
                        {hasMark && (
                          <span
                            aria-hidden="true"
                            className={cn(
                              'mt-0.5 h-1 w-1 rounded-full',
                              isSelected ? 'bg-[var(--orange-on-primary)]' : 'bg-[var(--orange-primary)]',
                            )}
                          />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      );
    };

    return (
      <div
        ref={setRootRef}
        className={cn(
          'rounded-[var(--orange-radius-card)] border border-[var(--orange-card-border)] bg-[var(--orange-card-surface)] p-3.5',
          effectiveMonths === 2 ? 'grid grid-cols-2 gap-4' : 'flex flex-col gap-2.5',
          className,
        )}
        {...props}
      >
        {monthGrids.map((panel, idx) => renderMonthPanel(panel, idx, monthGrids.length))}
      </div>
    );
  },
);
OrangeCalendar.displayName = 'OrangeCalendar';

export interface OrangeDatePickerProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'value' | 'defaultValue' | 'onChange'> {
  mode?: 'single' | 'range';
  value?: string | null;
  defaultValue?: string | null;
  onChange?: (iso: string | null) => void;
  rangeValue?: OrangeDateRange;
  defaultRangeValue?: OrangeDateRange;
  onRangeChange?: (range: OrangeDateRange) => void;
  markedDates?: string[];
  minDate?: string;
  maxDate?: string;
  months?: 1 | 2 | 'auto';
  required?: boolean;
  placeholder?: string;
  clearable?: boolean;
  size?: 'xs' | 'sm' | 'md';
}

export const OrangeDatePicker = /*#__PURE__*/ React.forwardRef<HTMLButtonElement, OrangeDatePickerProps>(
  (
    {
      mode = 'single',
      value,
      defaultValue = null,
      onChange,
      rangeValue,
      defaultRangeValue,
      onRangeChange,
      markedDates,
      minDate,
      maxDate,
      months,
      disabled,
      required,
      id,
      name,
      placeholder,
      clearable = true,
      size = 'md',
      'aria-describedby': ariaDescribedBy,
      'aria-invalid': ariaInvalid,
      className,
      ...buttonProps
    },
    forwardedRef,
  ) => {
    const locale = useOrangeLocale();
    const field = useOrangeField();
    const win = useOrangeWindow();
    const foldLayout = useFoldSafeOverlay({ strategy: 'auto', enabled: true });
    const [currentValue, setCurrentValue] = useControllableState<string | null>({
      value,
      defaultValue,
      onChange: (next) => onChange?.(next),
    });
    const [currentRange, setCurrentRange] = useControllableState<OrangeDateRange>({
      value: rangeValue,
      defaultValue: defaultRangeValue ?? { start: null, end: null },
      onChange: (next) => onRangeChange?.(next),
    });
    const resolvedDisabled = disabled ?? field?.disabled ?? false;
    const resolvedRequired = required ?? field?.required;
    const resolvedId = id ?? field?.id;
    const describedBy =
      [field?.describedBy, ariaDescribedBy].filter(Boolean).join(' ') || undefined;
    const resolvedInvalid = ariaInvalid ?? (field?.invalid ? true : undefined);
    const [open, setOpen] = useState(false);
    const triggerRef = useRef<HTMLButtonElement | null>(null);

    const setTriggerRef = (el: HTMLButtonElement | null) => {
      triggerRef.current = el;
      if (typeof forwardedRef === 'function') forwardedRef(el);
      else if (forwardedRef) forwardedRef.current = el;
    };

    const effectiveMonths: 1 | 2 | 'auto' = months ?? (mode === 'range' ? 'auto' : 1);
    const useDualPopover =
      effectiveMonths === 2 || (effectiveMonths === 'auto' && foldLayout.availWidth >= 620);

    const resolvedPlaceholder =
      placeholder ?? (mode === 'range' ? locale.calendar.selectRange : locale.calendar.selectDate);
    const normalizedRange = normalizeDateRange(currentRange);

    const labelText =
      mode === 'single'
        ? currentValue || resolvedPlaceholder
        : normalizedRange.start
          ? normalizedRange.end
            ? `${normalizedRange.start}${locale.calendar.rangeSeparator}${normalizedRange.end}`
            : `${normalizedRange.start}${locale.calendar.rangeSeparator.trimEnd()}`
          : resolvedPlaceholder;
    const hasValue = mode === 'single' ? Boolean(currentValue) : Boolean(normalizedRange.start);
    const hiddenValue =
      mode === 'single'
        ? (currentValue ?? '')
        : normalizedRange.start
          ? normalizedRange.end
            ? `${normalizedRange.start}/${normalizedRange.end}`
            : normalizedRange.start
          : '';

    const triggerButton = (
      <button
        ref={setTriggerRef}
        id={resolvedId}
        type="button"
        disabled={resolvedDisabled}
        aria-required={resolvedRequired || undefined}
        aria-describedby={describedBy}
        aria-invalid={resolvedInvalid}
        onClick={win.posture === 'tabletop' ? () => !resolvedDisabled && setOpen(true) : undefined}
        {...buttonProps}
        className={cn(
          'orange-press-button inline-flex min-w-0 flex-1 items-center justify-between gap-2.5 bg-[var(--orange-input-surface)] font-medium',
          size === 'xs'
            ? 'orange-hit-expand h-[var(--orange-control-h-xs)] rounded-[9px] px-2.5 text-[12px]'
            : size === 'sm'
              ? 'h-[var(--orange-control-h-sm)] rounded-[12px] px-[var(--orange-control-px-sm)] text-[12px]'
              : 'h-[var(--orange-control-h-md)] rounded-[12px] px-[var(--orange-control-px-md)] text-[13px]',
          'disabled:cursor-not-allowed disabled:opacity-45',
          hasValue ? 'text-[var(--orange-text-primary)]' : 'text-[var(--orange-text-hint)]',
        )}
      >
        <span className="flex min-w-0 items-center gap-2 truncate tabular-nums">
          <CalendarIcon className={cn('shrink-0 text-[var(--orange-primary)]', size === 'xs' ? 'h-3.5 w-3.5' : 'h-4 w-4')} aria-hidden="true" />
          <span className="truncate">{labelText}</span>
        </span>
      </button>
    );

    const calendarNode = (
      <OrangeCalendar
        mode={mode}
        months={effectiveMonths}
        value={currentValue}
        minDate={minDate}
        maxDate={maxDate}
        onChange={(iso) => {
          setCurrentValue(iso);
          setOpen(false);
        }}
        rangeValue={normalizedRange}
        onRangeChange={(range) => {
          setCurrentRange(range);
          if (range.start && range.end) {
            setOpen(false);
          }
        }}
        markedDates={markedDates}
        className="border-none p-1.5"
      />
    );

    return (
      <div className={cn('inline-flex items-center gap-1', className)}>
        {name !== undefined && (
          <input type="hidden" name={name} value={hiddenValue} disabled={resolvedDisabled} />
        )}
        {win.posture === 'tabletop' ? (
          <>
            {triggerButton}
            <OrangeSheet
              open={resolvedDisabled ? false : open}
              onOpenChange={(next) => {
                if (!resolvedDisabled) setOpen(next);
              }}
              side="bottom"
              title={resolvedPlaceholder}
              className={useDualPopover ? 'w-[min(100vw,680px)]' : undefined}
            >
              {calendarNode}
            </OrangeSheet>
          </>
        ) : (
          <OrangePopover
            open={resolvedDisabled ? false : open}
            onOpenChange={(next) => {
              if (!resolvedDisabled) setOpen(next);
            }}
            align="start"
            className={
              useDualPopover
                ? 'w-[620px] max-w-[calc(100vw-24px)] p-2'
                : 'w-[310px] max-w-[calc(100vw-24px)] p-2'
            }
            trigger={triggerButton}
          >
            {calendarNode}
          </OrangePopover>
        )}
        {clearable && hasValue && !resolvedDisabled && (
          <button
            type="button"
            aria-label={locale.calendar.clear}
            onClick={() => {
              if (mode === 'single') setCurrentValue(null);
              else setCurrentRange({ start: null, end: null });
              requestAnimationFrame(() => triggerRef.current?.focus());
            }}
            className="orange-hit-expand orange-press-toolbar flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--orange-button-gray-fill)] text-[var(--orange-text-tertiary)] hover:text-[var(--orange-text-primary)]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>
    );
  },
);
OrangeDatePicker.displayName = 'OrangeDatePicker';

export interface OrangeColorPickerProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  value?: string;
  defaultValue?: string;
  onChange?: (hex: string) => void;
  presets?: string[];
  disabled?: boolean;
  name?: string;
  layout?: 'auto' | 'vertical' | 'horizontal';
}

const DEFAULT_COLOR_PRESETS = ORANGE_SEED_PRESETS.map((p) => p.seedColor ?? '#0F77FF');

export const OrangeColorPicker = /*#__PURE__*/ React.forwardRef<HTMLDivElement, OrangeColorPickerProps>(
  (
    {
      value,
      defaultValue = '#FF6A1A',
      onChange,
      presets = DEFAULT_COLOR_PRESETS,
      disabled,
      name,
      id,
      layout = 'auto',
      'aria-describedby': ariaDescribedBy,
      'aria-invalid': ariaInvalid,
      className,
      ...props
    },
    ref,
  ) => {
    const locale = useOrangeLocale();
    const field = useOrangeField();
    const [currentValue, setCurrentValue] = useControllableState<string>({
      value,
      defaultValue,
      onChange,
    });
    const resolvedDisabled = disabled ?? field?.disabled ?? false;
    const describedBy =
      [field?.describedBy, ariaDescribedBy].filter(Boolean).join(' ') || undefined;
    const resolvedInvalid = ariaInvalid ?? (field?.invalid ? true : undefined);
    const initialHex = normalizeHex(currentValue) ?? '#FF6A1A';
    const initial = hexToHsvFloat(initialHex) ?? { h: 22, s: 90, v: 100 };
    const [hsv, setHsv] = useState(initial);
    const [exactHex, setExactHex] = useState(initialHex);
    const [hexInput, setHexInput] = useState(initialHex);
    const hsvRef = useRef(initial);
    hsvRef.current = hsv;
    const areaRef = useRef<HTMLDivElement | null>(null);
    const draggingRef = useRef(false);
    // Track last emitted HEX so parent echo of #FFFFFF / #000000 / dark colors never wipes hsv.h to 0
    const lastEmittedHexRef = useRef<string>(initialHex);

    useEffect(() => {
      const normalized = normalizeHex(currentValue);
      const parsed = normalized ? hexToHsvFloat(normalized) : null;
      if (!normalized || !parsed) return;
      if (normalized === lastEmittedHexRef.current) return;
      lastEmittedHexRef.current = normalized;
      const nextHsv = parsed.s === 0 || parsed.v === 0 ? { ...parsed, h: hsvRef.current.h } : parsed;
      hsvRef.current = nextHsv;
      setHsv(nextHsv);
      setExactHex(normalized);
      setHexInput(normalized);
    }, [currentValue]);

    const emitValue = (hex: string) => {
      if (value === undefined) {
        setCurrentValue(hex);
      } else {
        onChange?.(hex);
      }
    };

    const commitHsv = (next: { h: number; s: number; v: number }, overrideHex?: string) => {
      hsvRef.current = next;
      const hex = overrideHex ?? hsvToHex(next.h, next.s, next.v);
      lastEmittedHexRef.current = hex;
      setHsv(next);
      setExactHex(hex);
      setHexInput(hex);
      emitValue(hex);
    };

    const updateFromPointer = (clientX: number, clientY: number) => {
      const el = areaRef.current;
      if (!el || resolvedDisabled) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const s = Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100));
      const v = Math.min(100, Math.max(0, (1 - (clientY - rect.top) / rect.height) * 100));
      commitHsv({ h: hsvRef.current.h, s, v });
    };

    const hueHex = hsvToHex(hsv.h, 100, 100);
    const currentHex = exactHex;
    const roundedS = Math.round(hsv.s);
    const roundedV = Math.round(hsv.v);
    const roundedH = Math.min(359, Math.max(0, Math.round(hsv.h)));
    const areaAriaLabel =
      locale.colorPicker.areaLabel === DEFAULT_ORANGE_LOCALE.colorPicker.areaLabel
        ? '饱和度与明度面板（方向键微调）'
        : locale.colorPicker.areaLabel;

    return (
      <div
        ref={ref}
        id={id}
        className={cn(
          'orange-container-inline rounded-[var(--orange-radius-card)] border border-[var(--orange-card-border)] bg-[var(--orange-card-surface)] p-3.5',
          resolvedDisabled && 'opacity-45 pointer-events-none',
          className,
        )}
        {...props}
      >
        {name !== undefined && (
          <input type="hidden" name={name} value={currentHex} disabled={resolvedDisabled} />
        )}
        <div
          className={cn(
            layout === 'vertical'
              ? 'flex flex-col gap-3'
              : layout === 'horizontal'
                ? 'grid grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] items-start gap-4'
                : 'grid grid-cols-1 gap-3 @[420px]:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] @[420px]:items-start @[420px]:gap-4',
          )}
        >
          <div
            ref={areaRef}
            role="slider"
            tabIndex={resolvedDisabled ? -1 : 0}
            aria-disabled={resolvedDisabled || undefined}
            aria-label={areaAriaLabel}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={roundedS}
            aria-valuetext={`S ${roundedS}%, V ${roundedV}%`}
            onKeyDown={(e) => {
              if (resolvedDisabled) return;
              const delta = e.shiftKey ? 10 : 2;
              const cur = hsvRef.current;
              if (e.key === 'ArrowLeft') {
                e.preventDefault();
                commitHsv({ ...cur, s: Math.max(0, cur.s - delta) });
              } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                commitHsv({ ...cur, s: Math.min(100, cur.s + delta) });
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                commitHsv({ ...cur, v: Math.min(100, cur.v + delta) });
              } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                commitHsv({ ...cur, v: Math.max(0, cur.v - delta) });
              }
            }}
            onPointerDown={(e) => {
              if (resolvedDisabled || (e.pointerType === 'mouse' && e.button !== 0)) return;
              draggingRef.current = true;
              try {
                e.currentTarget.setPointerCapture?.(e.pointerId);
              } catch {
                // Ignore synthetic pointer events without active capture
              }
              updateFromPointer(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (!draggingRef.current) return;
              updateFromPointer(e.clientX, e.clientY);
            }}
            onPointerUp={() => {
              draggingRef.current = false;
            }}
            onPointerCancel={() => {
              draggingRef.current = false;
            }}
            onLostPointerCapture={() => {
              draggingRef.current = false;
            }}
            style={{ backgroundColor: hueHex }}
            className={cn(
              'relative w-full touch-none rounded-[12px]',
              layout === 'vertical'
                ? 'h-36'
                : layout === 'horizontal'
                  ? 'aspect-[4/3]'
                  : 'h-36 @[420px]:aspect-[4/3] @[420px]:h-auto',
              resolvedDisabled ? 'cursor-not-allowed' : 'cursor-crosshair',
            )}
          >
            <div className="absolute inset-0 overflow-hidden rounded-[12px]">
              <div
                className="absolute inset-0"
                style={{ background: 'linear-gradient(to right, #fff, transparent)' }}
              />
              <div
                className="absolute inset-0"
                style={{ background: 'linear-gradient(to top, #000, transparent)' }}
              />
            </div>
            <span
              style={{
                left: `${hsv.s}%`,
                top: `${100 - hsv.v}%`,
                backgroundColor: currentHex,
              }}
              className="pointer-events-none absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_1px_4px_rgba(0,0,0,0.45)]"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-3">
            <div className="flex items-center py-1.5">
              <input
                type="range"
                aria-label={locale.colorPicker.hueLabel}
                disabled={resolvedDisabled}
                min={0}
                max={359}
                value={roundedH}
                onChange={(e) => commitHsv({ ...hsvRef.current, h: Number(e.target.value) })}
                style={{
                  background:
                    'linear-gradient(to right, #f00 0%, #ff0 17%, #0f0 33%, #0ff 50%, #00f 67%, #f0f 83%, #f00 100%)',
                }}
                className="orange-hue-slider h-3 w-full cursor-pointer rounded-full disabled:cursor-not-allowed"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className="h-8 w-8 shrink-0 rounded-[9px] border border-[var(--orange-divider)]"
                style={{ backgroundColor: currentHex }}
              />
              <input
                id={id ? undefined : field?.id}
                type="text"
                aria-label={locale.colorPicker.hexLabel}
                aria-describedby={describedBy}
                aria-invalid={resolvedInvalid}
                disabled={resolvedDisabled}
                value={hexInput}
                onChange={(e) => {
                  const raw = e.target.value;
                  setHexInput(raw);
                  const normalized = normalizeHex(raw);
                  const parsed = normalized ? hexToHsvFloat(normalized) : null;
                  if (normalized && parsed) {
                    const nextHsv = parsed.s === 0 || parsed.v === 0 ? { ...parsed, h: hsvRef.current.h } : parsed;
                    hsvRef.current = nextHsv;
                    lastEmittedHexRef.current = normalized;
                    setHsv(nextHsv);
                    setExactHex(normalized);
                    emitValue(normalized);
                  }
                }}
                onBlur={() => {
                  setHexInput(normalizeHex(hexInput) ?? currentHex);
                }}
                className="h-8 w-[96px] rounded-[9px] bg-[var(--orange-input-surface)] px-2.5 font-mono text-[12px] text-[var(--orange-text-primary)] focus-visible:outline-none focus:ring-1 focus:ring-[var(--orange-primary)]"
              />
              <div
                className={cn(
                  'flex flex-1 flex-wrap items-center gap-1.5',
                  layout === 'vertical'
                    ? 'justify-end'
                    : layout === 'horizontal'
                      ? 'basis-full justify-start'
                      : 'justify-end @[420px]:basis-full @[420px]:justify-start',
                )}
              >
                {presets.map((hex) => {
                  const normalizedPreset = normalizeHex(hex);
                  const parsedPreset = normalizedPreset ? hexToHsvFloat(normalizedPreset) : null;
                  const active = normalizedPreset !== null && normalizedPreset === currentHex;
                  return (
                    <button
                      key={hex}
                      type="button"
                      disabled={resolvedDisabled}
                      aria-label={locale.forms.colorSwatch(hex)}
                      onClick={() => {
                        if (normalizedPreset && parsedPreset) {
                          const nextHsv =
                            parsedPreset.s === 0 || parsedPreset.v === 0
                              ? { ...parsedPreset, h: hsvRef.current.h }
                              : parsedPreset;
                          commitHsv(nextHsv, normalizedPreset);
                        }
                      }}
                      style={{ backgroundColor: hex }}
                      className={cn(
                        'orange-hit-expand h-6 w-6 rounded-full border-2 transition-transform',
                        active ? 'scale-110 border-[var(--orange-text-primary)]' : 'border-transparent',
                      )}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  },
);
OrangeColorPicker.displayName = 'OrangeColorPicker';
