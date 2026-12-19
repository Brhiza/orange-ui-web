import { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { cn } from './cn.js';
import { ORANGE_SEED_PRESETS } from '../theme/colorScheme.js';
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

const WEEKDAYS = ['一', '二', '三', '四', '五', '六', '日'];

export interface OrangeCalendarProps {
  mode?: 'single' | 'range';
  value?: string | null;
  onChange?: (iso: string) => void;
  rangeValue?: OrangeDateRange;
  onRangeChange?: (range: OrangeDateRange) => void;
  markedDates?: string[];
  minDate?: string;
  maxDate?: string;
  showTodayButton?: boolean;
  className?: string;
}

export function OrangeCalendar({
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
}: OrangeCalendarProps) {
  const activeTargetIso = mode === 'single' ? value : rangeValue?.start;
  const initialDate = (activeTargetIso ? parseIsoDate(activeTargetIso) : null) ?? new Date();

  const [cursor, setCursor] = useState(() => ({
    year: initialDate.getFullYear(),
    month: initialDate.getMonth(),
  }));

  useEffect(() => {
    if (!activeTargetIso) return;
    const parsed = parseIsoDate(activeTargetIso);
    if (!parsed) return;
    setCursor((prev) =>
      prev.year === parsed.getFullYear() && prev.month === parsed.getMonth()
        ? prev
        : { year: parsed.getFullYear(), month: parsed.getMonth() },
    );
  }, [activeTargetIso]);

  const todayIso = useMemo(() => formatIsoDate(new Date()), []);
  const markedSet = useMemo(() => new Set(markedDates), [markedDates]);
  const cells = useMemo(
    () => buildCalendarMonthGrid(cursor.year, cursor.month),
    [cursor.year, cursor.month],
  );

  // Normalize inverted rangeValue for display
  const rawStart = rangeValue?.start ?? null;
  const rawEnd = rangeValue?.end ?? null;
  const normStart = rawStart && rawEnd && rawStart > rawEnd ? rawEnd : rawStart;
  const normEnd = rawStart && rawEnd && rawStart > rawEnd ? rawStart : rawEnd;

  const shiftMonth = (delta: number) => {
    const next = new Date(cursor.year, cursor.month + delta, 1);
    setCursor({ year: next.getFullYear(), month: next.getMonth() });
  };

  const todayDisabled =
    (minDate !== undefined && todayIso < minDate) || (maxDate !== undefined && todayIso > maxDate);

  const handleDayClick = (iso: string) => {
    if (mode === 'single') {
      onChange?.(iso);
      return;
    }
    if (!normStart || (normStart && normEnd)) {
      onRangeChange?.({ start: iso, end: null });
    } else if (iso < normStart) {
      onRangeChange?.({ start: iso, end: normStart });
    } else {
      onRangeChange?.({ start: normStart, end: iso });
    }
  };

  return (
    <div
      className={cn(
        'flex flex-col gap-2.5 rounded-[var(--orange-radius-card)] border border-[var(--orange-card-border)] bg-[var(--orange-card-surface)] p-3.5',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          aria-label="上个月"
          onClick={() => shiftMonth(-1)}
          className="orange-press-toolbar flex h-8 w-8 items-center justify-center rounded-full bg-[var(--orange-button-gray-fill)] text-[var(--orange-text-secondary)] hover:text-[var(--orange-text-primary)]"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>
        <div className="flex items-center gap-2">
          <span className="text-[14px] font-semibold tabular-nums text-[var(--orange-text-primary)]">
            {cursor.year} 年 {cursor.month + 1} 月
          </span>
          {showTodayButton && (
            <button
              type="button"
              disabled={todayDisabled}
              onClick={() => {
                const now = new Date();
                setCursor({ year: now.getFullYear(), month: now.getMonth() });
                if (mode === 'single') onChange?.(todayIso);
              }}
              className="rounded-full bg-[var(--orange-button-gray-fill)] px-2 py-0.5 text-[11px] font-medium text-[var(--orange-primary)] hover:bg-[var(--orange-primary)]/12 disabled:pointer-events-none disabled:opacity-40"
            >
              今天
            </button>
          )}
        </div>
        <button
          type="button"
          aria-label="下个月"
          onClick={() => shiftMonth(1)}
          className="orange-press-toolbar flex h-8 w-8 items-center justify-center rounded-full bg-[var(--orange-button-gray-fill)] text-[var(--orange-text-secondary)] hover:text-[var(--orange-text-primary)]"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="grid grid-cols-7 text-center text-[11px] font-medium text-[var(--orange-text-tertiary)]">
        {WEEKDAYS.map((w) => (
          <span key={w} className="py-1">
            {w}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-y-1">
        {cells.map((cell) => {
          const disabled =
            (minDate !== undefined && cell.iso < minDate) ||
            (maxDate !== undefined && cell.iso > maxDate);
          const isSingleSelected = mode === 'single' && value === cell.iso;
          const isRangeEdge =
            mode === 'range' && (cell.iso === normStart || cell.iso === normEnd);
          const inRange =
            mode === 'range' &&
            normStart !== null &&
            normEnd !== null &&
            cell.iso > normStart &&
            cell.iso < normEnd;
          const isSelected = isSingleSelected || isRangeEdge;
          const isToday = cell.iso === todayIso;
          const hasMark = markedSet.has(cell.iso);

          return (
            <button
              key={cell.iso}
              type="button"
              disabled={disabled}
              aria-label={cell.iso}
              aria-pressed={isSelected}
              onClick={() => handleDayClick(cell.iso)}
              className={cn(
                'relative flex h-9 flex-col items-center justify-center rounded-[10px] text-[13px] tabular-nums transition-colors',
                'disabled:pointer-events-none disabled:opacity-30',
                inRange && 'rounded-none bg-[var(--orange-primary)]/14 text-[var(--orange-primary)]',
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
          );
        })}
      </div>
    </div>
  );
}

export interface OrangeDatePickerProps {
  mode?: 'single' | 'range';
  value?: string | null;
  onChange?: (iso: string | null) => void;
  rangeValue?: OrangeDateRange;
  onRangeChange?: (range: OrangeDateRange) => void;
  markedDates?: string[];
  minDate?: string;
  maxDate?: string;
  disabled?: boolean;
  placeholder?: string;
  clearable?: boolean;
  size?: 'sm' | 'md';
  className?: string;
}

export function OrangeDatePicker({
  mode = 'single',
  value,
  onChange,
  rangeValue,
  onRangeChange,
  markedDates,
  minDate,
  maxDate,
  disabled = false,
  placeholder = '选择日期',
  clearable = true,
  size = 'md',
  className,
}: OrangeDatePickerProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  const labelText =
    mode === 'single'
      ? value || placeholder
      : rangeValue?.start
        ? rangeValue.end
          ? `${rangeValue.start} ~ ${rangeValue.end}`
          : `${rangeValue.start} ~`
        : placeholder;
  const hasValue = mode === 'single' ? Boolean(value) : Boolean(rangeValue?.start);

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
            ref={triggerRef}
            type="button"
            disabled={disabled}
            className={cn(
              'orange-press-button inline-flex min-w-0 flex-1 items-center justify-between gap-2.5 rounded-[12px] bg-[var(--orange-input-surface)] font-medium',
              size === 'sm'
                ? 'h-[var(--orange-control-h-sm)] px-[var(--orange-control-px-sm)] text-[12px]'
                : 'h-[var(--orange-control-h-md)] px-[var(--orange-control-px-md)] text-[13px]',
              'disabled:cursor-not-allowed disabled:opacity-45',
              hasValue ? 'text-[var(--orange-text-primary)]' : 'text-[var(--orange-text-hint)]',
            )}
          >
            <span className="flex min-w-0 items-center gap-2 truncate tabular-nums">
              <CalendarIcon className="h-4 w-4 shrink-0 text-[var(--orange-primary)]" aria-hidden="true" />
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
          rangeValue={rangeValue}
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
          aria-label="清空日期"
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
}

export interface OrangeColorPickerProps {
  value: string;
  onChange: (hex: string) => void;
  presets?: string[];
  disabled?: boolean;
  className?: string;
}

const DEFAULT_COLOR_PRESETS = ORANGE_SEED_PRESETS.map((p) => p.seedColor ?? '#0F77FF');

export function OrangeColorPicker({
  value,
  onChange,
  presets = DEFAULT_COLOR_PRESETS,
  disabled = false,
  className,
}: OrangeColorPickerProps) {
  const initial = hexToHsv(value) ?? { h: 22, s: 90, v: 100 };
  const [hsv, setHsv] = useState(initial);
  const [hexInput, setHexInput] = useState(() => hsvToHex(initial.h, initial.s, initial.v));
  const areaRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);
  // Track last emitted HEX so parent echo of #FFFFFF / #000000 / dark colors never wipes hsv.h to 0
  const lastEmittedHexRef = useRef<string>(hsvToHex(initial.h, initial.s, initial.v));

  useEffect(() => {
    const parsed = hexToHsv(value);
    if (!parsed) return;
    const normalized = hsvToHex(parsed.h, parsed.s, parsed.v);
    if (normalized === lastEmittedHexRef.current) return;
    lastEmittedHexRef.current = normalized;
    setHsv(parsed);
    setHexInput(normalized);
  }, [value]);

  const commitHsv = (next: { h: number; s: number; v: number }) => {
    setHsv(next);
    const hex = hsvToHex(next.h, next.s, next.v);
    lastEmittedHexRef.current = hex;
    setHexInput(hex);
    onChange(hex);
  };

  const updateFromPointer = (clientX: number, clientY: number) => {
    const el = areaRef.current;
    if (!el || disabled) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const s = Math.round(Math.min(1, Math.max(0, (clientX - rect.left) / rect.width)) * 100);
    const v = Math.round(Math.min(1, Math.max(0, 1 - (clientY - rect.top) / rect.height)) * 100);
    setHsv((prev) => {
      const next = { h: prev.h, s, v };
      const hex = hsvToHex(next.h, next.s, next.v);
      lastEmittedHexRef.current = hex;
      setHexInput(hex);
      onChange(hex);
      return next;
    });
  };

  const hueHex = hsvToHex(hsv.h, 100, 100);
  const currentHex = hsvToHex(hsv.h, hsv.s, hsv.v);

  return (
    <div
      className={cn(
        'flex flex-col gap-3 rounded-[var(--orange-radius-card)] border border-[var(--orange-card-border)] bg-[var(--orange-card-surface)] p-3.5',
        disabled && 'opacity-45 pointer-events-none',
        className,
      )}
    >
      <div
        ref={areaRef}
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled || undefined}
        aria-label="饱和度与明度面板（方向键微调）"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={hsv.s}
        aria-valuetext={`饱和度 ${hsv.s}%，明度 ${hsv.v}%`}
        onKeyDown={(e) => {
          if (disabled) return;
          const delta = e.shiftKey ? 10 : 2;
          if (e.key === 'ArrowLeft') {
            e.preventDefault();
            commitHsv({ ...hsv, s: Math.max(0, hsv.s - delta) });
          } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            commitHsv({ ...hsv, s: Math.min(100, hsv.s + delta) });
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            commitHsv({ ...hsv, v: Math.min(100, hsv.v + delta) });
          } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            commitHsv({ ...hsv, v: Math.max(0, hsv.v - delta) });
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
          aria-label="色相"
          disabled={disabled}
          min={0}
          max={359}
          value={hsv.h}
          onChange={(e) => commitHsv({ ...hsv, h: Number(e.target.value) })}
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
          aria-label="HEX 色值"
          disabled={disabled}
          value={hexInput}
          onChange={(e) => {
            const raw = e.target.value;
            setHexInput(raw);
            const trimmed = raw.trim();
            const parsed = hexToHsv(trimmed);
            if (parsed) {
              const normalized = hsvToHex(parsed.h, parsed.s, parsed.v);
              lastEmittedHexRef.current = normalized;
              setHsv(parsed);
              onChange(normalized);
            }
          }}
          onBlur={() => {
            if (!hexToHsv(hexInput.trim())) {
              setHexInput(currentHex);
            } else {
              setHexInput(currentHex);
            }
          }}
          className="h-8 w-[96px] rounded-[9px] bg-[var(--orange-input-surface)] px-2.5 font-mono text-[12px] text-[var(--orange-text-primary)] focus-visible:outline-none focus:ring-1 focus:ring-[var(--orange-primary)]"
        />
        <div className="flex flex-1 flex-wrap items-center justify-end gap-1.5">
          {presets.map((hex) => {
            const parsedPreset = hexToHsv(hex);
            const active =
              parsedPreset !== null && hsvToHex(parsedPreset.h, parsedPreset.s, parsedPreset.v) === currentHex;
            return (
              <button
                key={hex}
                type="button"
                disabled={disabled}
                aria-label={`预设色 ${hex}`}
                onClick={() => {
                  if (parsedPreset) commitHsv(parsedPreset);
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
}
