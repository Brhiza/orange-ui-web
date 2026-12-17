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
  const hue = ((h % 360) + 360) % 360;
  const sat = Math.min(100, Math.max(0, s)) / 100;
  const val = Math.min(100, Math.max(0, v)) / 100;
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
  const clean = hex.trim().replace(/^#/, '');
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
  className,
}: OrangeCalendarProps) {
  const initialDate =
    (value ? parseIsoDate(value) : null) ??
    (rangeValue?.start ? parseIsoDate(rangeValue.start) : null) ??
    new Date();

  const [cursor, setCursor] = useState(() => ({
    year: initialDate.getFullYear(),
    month: initialDate.getMonth(),
  }));

  const todayIso = useMemo(() => formatIsoDate(new Date()), []);
  const markedSet = useMemo(() => new Set(markedDates), [markedDates]);
  const cells = useMemo(
    () => buildCalendarMonthGrid(cursor.year, cursor.month),
    [cursor.year, cursor.month],
  );

  const shiftMonth = (delta: number) => {
    const next = new Date(cursor.year, cursor.month + delta, 1);
    setCursor({ year: next.getFullYear(), month: next.getMonth() });
  };

  const handleDayClick = (iso: string) => {
    if (mode === 'single') {
      onChange?.(iso);
      return;
    }
    const start = rangeValue?.start ?? null;
    const end = rangeValue?.end ?? null;
    if (!start || (start && end)) {
      onRangeChange?.({ start: iso, end: null });
    } else if (iso < start) {
      onRangeChange?.({ start: iso, end: start });
    } else {
      onRangeChange?.({ start, end: iso });
    }
  };

  return (
    <div
      className={cn(
        'flex flex-col gap-2.5 rounded-[var(--orange-radius-card)] border border-black/[0.04] bg-[var(--orange-card-surface)] p-3.5 dark:border-white/[0.06]',
        className,
      )}
    >
      <div className="flex items-center justify-between">
        <button
          type="button"
          aria-label="上个月"
          onClick={() => shiftMonth(-1)}
          className="orange-press-toolbar flex h-8 w-8 items-center justify-center rounded-full bg-[var(--orange-button-gray-fill)] text-[var(--orange-text-secondary)] hover:text-[var(--orange-text-primary)]"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="text-[14px] font-semibold tabular-nums text-[var(--orange-text-primary)]">
          {cursor.year} 年 {cursor.month + 1} 月
        </span>
        <button
          type="button"
          aria-label="下个月"
          onClick={() => shiftMonth(1)}
          className="orange-press-toolbar flex h-8 w-8 items-center justify-center rounded-full bg-[var(--orange-button-gray-fill)] text-[var(--orange-text-secondary)] hover:text-[var(--orange-text-primary)]"
        >
          <ChevronRight className="h-4 w-4" />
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
          const rangeStart = rangeValue?.start ?? null;
          const rangeEnd = rangeValue?.end ?? null;
          const isRangeEdge =
            mode === 'range' && (cell.iso === rangeStart || cell.iso === rangeEnd);
          const inRange =
            mode === 'range' &&
            rangeStart !== null &&
            rangeEnd !== null &&
            cell.iso > rangeStart &&
            cell.iso < rangeEnd;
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
  placeholder?: string;
  clearable?: boolean;
  className?: string;
}

export function OrangeDatePicker({
  mode = 'single',
  value,
  onChange,
  rangeValue,
  onRangeChange,
  markedDates,
  placeholder = '选择日期',
  clearable = true,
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
        open={open}
        onOpenChange={setOpen}
        align="start"
        className="w-[310px] p-2"
        trigger={
          <button
            ref={triggerRef}
            type="button"
            className={cn(
              'orange-press-button inline-flex h-[40px] items-center justify-between gap-2.5 rounded-[12px] bg-[var(--orange-input-surface)] px-3 text-[13px] font-medium',
              hasValue ? 'text-[var(--orange-text-primary)]' : 'text-[var(--orange-text-hint)]',
            )}
          >
            <span className="flex items-center gap-2 truncate tabular-nums">
              <CalendarIcon className="h-4 w-4 shrink-0 text-[var(--orange-primary)]" />
              <span className="truncate">{labelText}</span>
            </span>
          </button>
        }
      >
        <OrangeCalendar
          mode={mode}
          value={value}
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
      {clearable && hasValue && (
        <button
          type="button"
          aria-label="清空日期"
          onClick={() => {
            if (mode === 'single') onChange?.(null);
            else onRangeChange?.({ start: null, end: null });
            requestAnimationFrame(() => triggerRef.current?.focus());
          }}
          className="orange-press-toolbar flex h-8 w-8 items-center justify-center rounded-full bg-[var(--orange-button-gray-fill)] text-[var(--orange-text-tertiary)] hover:text-[var(--orange-text-primary)]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

export interface OrangeColorPickerProps {
  value: string;
  onChange: (hex: string) => void;
  presets?: string[];
  className?: string;
}

const DEFAULT_COLOR_PRESETS = ORANGE_SEED_PRESETS.map((p) => p.seedColor ?? '#0F77FF');

export function OrangeColorPicker({
  value,
  onChange,
  presets = DEFAULT_COLOR_PRESETS,
  className,
}: OrangeColorPickerProps) {
  const initial = hexToHsv(value) ?? { h: 22, s: 90, v: 100 };
  const [hsv, setHsv] = useState(initial);
  const [hexInput, setHexInput] = useState(() => hsvToHex(initial.h, initial.s, initial.v));
  const areaRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const parsed = hexToHsv(value);
    if (!parsed) return;
    setHsv(parsed);
    setHexInput(value.toUpperCase());
  }, [value]);

  const commitHsv = (next: { h: number; s: number; v: number }) => {
    setHsv(next);
    const hex = hsvToHex(next.h, next.s, next.v);
    setHexInput(hex);
    onChange(hex);
  };

  const updateFromPointer = (clientX: number, clientY: number) => {
    const el = areaRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const s = Math.round(Math.min(1, Math.max(0, (clientX - rect.left) / rect.width)) * 100);
    const v = Math.round(Math.min(1, Math.max(0, 1 - (clientY - rect.top) / rect.height)) * 100);
    commitHsv({ ...hsv, s, v });
  };

  const hueHex = hsvToHex(hsv.h, 100, 100);

  return (
    <div
      className={cn(
        'flex flex-col gap-3 rounded-[var(--orange-radius-card)] border border-black/[0.04] bg-[var(--orange-card-surface)] p-3.5 dark:border-white/[0.06]',
        className,
      )}
    >
      <div
        ref={areaRef}
        role="slider"
        tabIndex={0}
        aria-label="饱和度与明度面板（方向键微调）"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={hsv.s}
        aria-valuetext={`饱和度 ${hsv.s}%，明度 ${hsv.v}%`}
        onKeyDown={(e) => {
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
          e.currentTarget.setPointerCapture(e.pointerId);
          updateFromPointer(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (e.buttons !== 1 && e.pressure === 0) return;
          updateFromPointer(e.clientX, e.clientY);
        }}
        style={{ backgroundColor: hueHex }}
        className="relative h-36 w-full cursor-crosshair touch-none rounded-[12px]"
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
            backgroundColor: hsvToHex(hsv.h, hsv.s, hsv.v),
          }}
          className="pointer-events-none absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_1px_4px_rgba(0,0,0,0.45)]"
        />
      </div>

      <input
        type="range"
        aria-label="色相"
        min={0}
        max={359}
        value={hsv.h}
        onChange={(e) => commitHsv({ ...hsv, h: Number(e.target.value) })}
        style={{
          background:
            'linear-gradient(to right, #f00 0%, #ff0 17%, #0f0 33%, #0ff 50%, #00f 67%, #f0f 83%, #f00 100%)',
        }}
        className="h-3 w-full cursor-pointer appearance-none rounded-full"
      />

      <div className="flex items-center gap-2.5">
        <span
          className="h-8 w-8 shrink-0 rounded-[9px] border border-[var(--orange-divider)]"
          style={{ backgroundColor: hsvToHex(hsv.h, hsv.s, hsv.v) }}
        />
        <input
          type="text"
          aria-label="HEX 色值"
          value={hexInput}
          onChange={(e) => {
            const raw = e.target.value;
            setHexInput(raw);
            const parsed = hexToHsv(raw);
            if (parsed) {
              setHsv(parsed);
              onChange(raw.startsWith('#') ? raw.toUpperCase() : `#${raw.toUpperCase()}`);
            }
          }}
          className="h-8 w-[96px] rounded-[9px] bg-[var(--orange-input-surface)] px-2.5 font-mono text-[12px] text-[var(--orange-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--orange-primary)]"
        />
        <div className="flex flex-1 flex-wrap items-center justify-end gap-1.5">
          {presets.map((hex) => {
            const active = hex.toUpperCase() === hsvToHex(hsv.h, hsv.s, hsv.v);
            return (
              <button
                key={hex}
                type="button"
                aria-label={`预设色 ${hex}`}
                onClick={() => {
                  const parsed = hexToHsv(hex);
                  if (parsed) commitHsv(parsed);
                }}
                style={{ backgroundColor: hex }}
                className={cn(
                  'h-6 w-6 rounded-full border-2 transition-transform',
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
