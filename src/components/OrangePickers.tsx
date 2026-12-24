import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { cn } from './cn.js';
import { ORANGE_SEED_PRESETS } from '../theme/colorScheme.js';
import { DEFAULT_ORANGE_LOCALE, useOrangeLocale } from '../theme/OrangeLocaleContext.js';
import { OrangePopover } from './OrangeMenus.js';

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
      className,
      ...props
    },
    ref,
  ) => {
    const locale = useOrangeLocale();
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
      setCursor((prev) =>
        prev.year === parsed.getFullYear() && prev.month === parsed.getMonth()
          ? prev
          : { year: parsed.getFullYear(), month: parsed.getMonth() },
      );
      setFocusedIso(activeTargetIso);
    }, [activeTargetIso]);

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
    const cells = useMemo(
      () => buildCalendarMonthGrid(cursor.year, cursor.month),
      [cursor.year, cursor.month],
    );
    const weeks = useMemo(() => {
      const rows: OrangeCalendarCell[][] = [];
      for (let i = 0; i < cells.length; i += 7) {
        rows.push(cells.slice(i, i + 7));
      }
      return rows;
    }, [cells]);

    useEffect(() => {
      const pending = pendingFocusIsoRef.current;
      if (!pending) return;
      const btn = dayButtonRefs.current.get(pending);
      if (btn) {
        pendingFocusIsoRef.current = null;
        btn.focus();
      }
    }, [cells, focusedIso]);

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

    const enabledCells = cells.filter((c) => !isOutOfBounds(c.iso));
    const tabbableIso =
      (focusedIso && enabledCells.some((c) => c.iso === focusedIso) ? focusedIso : null) ??
      (activeTargetIso && enabledCells.some((c) => c.iso === activeTargetIso) ? activeTargetIso : null) ??
      (enabledCells.some((c) => c.iso === todayIso) ? todayIso : null) ??
      enabledCells.find((c) => c.isCurrentMonth)?.iso ??
      enabledCells[0]?.iso ??
      null;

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
      if (clampedDate.getFullYear() !== cursor.year || clampedDate.getMonth() !== cursor.month) {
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

    const monthTitle = locale.calendar.monthTitle(cursor.year, cursor.month + 1);

    return (
      <div
        ref={ref}
        className={cn(
          'flex flex-col gap-2.5 rounded-[var(--orange-radius-card)] border border-[var(--orange-card-border)] bg-[var(--orange-card-surface)] p-3.5',
          className,
        )}
        {...props}
      >
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            aria-label={locale.calendar.prevMonth}
            onClick={() => shiftMonth(-1)}
            className="orange-hit-expand orange-press-toolbar flex h-8 w-8 items-center justify-center rounded-full bg-[var(--orange-button-gray-fill)] text-[var(--orange-text-secondary)] hover:text-[var(--orange-text-primary)]"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <div className="flex items-center gap-2">
            <span className="text-[14px] font-semibold tabular-nums text-[var(--orange-text-primary)]">
              {monthTitle}
            </span>
            {showTodayButton && (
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
          <button
            type="button"
            aria-label={locale.calendar.nextMonth}
            onClick={() => shiftMonth(1)}
            className="orange-hit-expand orange-press-toolbar flex h-8 w-8 items-center justify-center rounded-full bg-[var(--orange-button-gray-fill)] text-[var(--orange-text-secondary)] hover:text-[var(--orange-text-primary)]"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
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

          {weeks.map((week, weekIdx) => (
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
                      inRange && 'bg-[var(--orange-primary)]/14',
                    )}
                  >
                    <button
                      ref={(el) => {
                        if (el) dayButtonRefs.current.set(cell.iso, el);
                        else dayButtonRefs.current.delete(cell.iso);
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
                        inRange && 'rounded-none text-[var(--orange-primary)]',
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
  },
);
OrangeCalendar.displayName = 'OrangeCalendar';

export interface OrangeDatePickerProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'value' | 'onChange'> {
  mode?: 'single' | 'range';
  value?: string | null;
  onChange?: (iso: string | null) => void;
  rangeValue?: OrangeDateRange;
  onRangeChange?: (range: OrangeDateRange) => void;
  markedDates?: string[];
  minDate?: string;
  maxDate?: string;
  placeholder?: string;
  clearable?: boolean;
  size?: 'xs' | 'sm' | 'md';
}

export const OrangeDatePicker = /*#__PURE__*/ React.forwardRef<HTMLButtonElement, OrangeDatePickerProps>(
  (
    {
      mode = 'single',
      value,
      onChange,
      rangeValue,
      onRangeChange,
      markedDates,
      minDate,
      maxDate,
      disabled = false,
      placeholder,
      clearable = true,
      size = 'md',
      className,
      ...buttonProps
    },
    forwardedRef,
  ) => {
    const locale = useOrangeLocale();
    const [open, setOpen] = useState(false);
    const triggerRef = useRef<HTMLButtonElement | null>(null);

    const setTriggerRef = (el: HTMLButtonElement | null) => {
      triggerRef.current = el;
      if (typeof forwardedRef === 'function') forwardedRef(el);
      else if (forwardedRef) forwardedRef.current = el;
    };

    const resolvedPlaceholder =
      placeholder ?? (mode === 'range' ? locale.calendar.selectRange : locale.calendar.selectDate);
    const normalizedRange = normalizeDateRange(rangeValue);

    const labelText =
      mode === 'single'
        ? value || resolvedPlaceholder
        : normalizedRange.start
          ? normalizedRange.end
            ? `${normalizedRange.start}${locale.calendar.rangeSeparator}${normalizedRange.end}`
            : `${normalizedRange.start}${locale.calendar.rangeSeparator.trimEnd()}`
          : resolvedPlaceholder;
    const hasValue = mode === 'single' ? Boolean(value) : Boolean(normalizedRange.start);

    return (
      <div className={cn('inline-flex items-center gap-1', className)}>
        <OrangePopover
          open={disabled ? false : open}
          onOpenChange={(next) => {
            if (!disabled) setOpen(next);
          }}
          align="start"
          className="w-[310px] max-w-[calc(100vw-24px)] p-2"
          trigger={
            <button
              ref={setTriggerRef}
              type="button"
              disabled={disabled}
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
          }
        >
          <OrangeCalendar
            mode={mode}
            value={value}
            minDate={minDate}
            maxDate={maxDate}
            onChange={(iso) => {
              onChange?.(iso);
              setOpen(false);
            }}
            rangeValue={normalizedRange}
            onRangeChange={(range) => {
              onRangeChange?.(range);
              if (range.start && range.end) {
                setOpen(false);
              }
            }}
            markedDates={markedDates}
            className="border-none p-1.5"
          />
        </OrangePopover>
        {clearable && hasValue && !disabled && (
          <button
            type="button"
            aria-label={locale.calendar.clear}
            onClick={() => {
              if (mode === 'single') onChange?.(null);
              else onRangeChange?.({ start: null, end: null });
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
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange'> {
  value: string;
  onChange: (hex: string) => void;
  presets?: string[];
  disabled?: boolean;
}

const DEFAULT_COLOR_PRESETS = ORANGE_SEED_PRESETS.map((p) => p.seedColor ?? '#0F77FF');

export const OrangeColorPicker = /*#__PURE__*/ React.forwardRef<HTMLDivElement, OrangeColorPickerProps>(
  ({ value, onChange, presets = DEFAULT_COLOR_PRESETS, disabled = false, className, ...props }, ref) => {
    const locale = useOrangeLocale();
    const initialHex = normalizeHex(value) ?? '#FF6A1A';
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
      const normalized = normalizeHex(value);
      const parsed = normalized ? hexToHsvFloat(normalized) : null;
      if (!normalized || !parsed) return;
      if (normalized === lastEmittedHexRef.current) return;
      lastEmittedHexRef.current = normalized;
      const nextHsv = parsed.s === 0 || parsed.v === 0 ? { ...parsed, h: hsvRef.current.h } : parsed;
      hsvRef.current = nextHsv;
      setHsv(nextHsv);
      setExactHex(normalized);
      setHexInput(normalized);
    }, [value]);

    const commitHsv = (next: { h: number; s: number; v: number }, overrideHex?: string) => {
      hsvRef.current = next;
      const hex = overrideHex ?? hsvToHex(next.h, next.s, next.v);
      lastEmittedHexRef.current = hex;
      setHsv(next);
      setExactHex(hex);
      setHexInput(hex);
      onChange(hex);
    };

    const updateFromPointer = (clientX: number, clientY: number) => {
      const el = areaRef.current;
      if (!el || disabled) return;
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
        className={cn(
          'flex flex-col gap-3 rounded-[var(--orange-radius-card)] border border-[var(--orange-card-border)] bg-[var(--orange-card-surface)] p-3.5',
          disabled && 'opacity-45 pointer-events-none',
          className,
        )}
        {...props}
      >
        <div
          ref={areaRef}
          role="slider"
          tabIndex={disabled ? -1 : 0}
          aria-disabled={disabled || undefined}
          aria-label={areaAriaLabel}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={roundedS}
          aria-valuetext={`S ${roundedS}%, V ${roundedV}%`}
          onKeyDown={(e) => {
            if (disabled) return;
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
            if (disabled || (e.pointerType === 'mouse' && e.button !== 0)) return;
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
            'relative h-36 w-full touch-none rounded-[12px]',
            disabled ? 'cursor-not-allowed' : 'cursor-crosshair',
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

        <div className="flex items-center py-1.5">
          <input
            type="range"
            aria-label={locale.colorPicker.hueLabel}
            disabled={disabled}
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

        <div className="flex items-center gap-2.5">
          <span
            className="h-8 w-8 shrink-0 rounded-[9px] border border-[var(--orange-divider)]"
            style={{ backgroundColor: currentHex }}
          />
          <input
            type="text"
            aria-label={locale.colorPicker.hexLabel}
            disabled={disabled}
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
                onChange(normalized);
              }
            }}
            onBlur={() => {
              setHexInput(normalizeHex(hexInput) ?? currentHex);
            }}
            className="h-8 w-[96px] rounded-[9px] bg-[var(--orange-input-surface)] px-2.5 font-mono text-[12px] text-[var(--orange-text-primary)] focus-visible:outline-none focus:ring-1 focus:ring-[var(--orange-primary)]"
          />
          <div className="flex flex-1 flex-wrap items-center justify-end gap-1.5">
            {presets.map((hex) => {
              const normalizedPreset = normalizeHex(hex);
              const parsedPreset = normalizedPreset ? hexToHsvFloat(normalizedPreset) : null;
              const active = normalizedPreset !== null && normalizedPreset === currentHex;
              return (
                <button
                  key={hex}
                  type="button"
                  disabled={disabled}
                  aria-label={`${locale.colorPicker.presetsLabel} ${hex}`}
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
    );
  },
);
OrangeColorPicker.displayName = 'OrangeColorPicker';
