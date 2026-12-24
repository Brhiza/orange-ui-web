import React from 'react';
import { RotateCcw } from 'lucide-react';
import { cn } from './cn.js';
import { OrangeSlider } from './OrangeControls.js';
import { useOrangeLocale } from '../theme/OrangeLocaleContext.js';

export interface OrangeLabeledSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  defaultValue?: number;
  detentFraction?: number;
  trackGradient?: string;
  formatValue?: (v: number) => string;
  /** 将用户输入文本解析为原始参数值；未提供时：无 formatValue 且量程 <= 4 按百分数除以 100，其余按原始数值直接解析。 */
  parseValue?: (raw: string) => number | null;
  /** 是否允许点击数值直接输入与悬停滚轮微调（默认 true）。 */
  enableNumericInput?: boolean;
  /** 旧回调别名，兼容既有调用方；可与 onValueChange 并存或二选一。 */
  onChange?: (v: number) => void;
  /** 旧提交回调别名，兼容既有调用方；可与 onValueCommit 并存或二选一。 */
  onCommit?: (v: number) => void;
  /** 推荐回调（与 OrangeSlider 对齐）。 */
  onValueChange?: (v: number) => void;
  /** 推荐提交回调（与 OrangeSlider 对齐）。 */
  onValueCommit?: (v: number) => void;
  layout?: 'stacked' | 'inline';
  disabled?: boolean;
  className?: string;
}

const NUMERIC_TEXT_RE = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i;

function getDecimalPrecision(n: number): number {
  if (!Number.isFinite(n)) return 0;
  const s = n.toString().toLowerCase();
  const expIdx = s.indexOf('e');
  if (expIdx >= 0) {
    const mantissa = s.slice(0, expIdx);
    const exp = Number.parseInt(s.slice(expIdx + 1), 10);
    const dotIdx = mantissa.indexOf('.');
    const fracLen = dotIdx >= 0 ? mantissa.length - dotIdx - 1 : 0;
    return Math.min(20, Math.max(0, fracLen - exp));
  }
  const dotIdx = s.indexOf('.');
  return dotIdx >= 0 ? Math.min(20, s.length - dotIdx - 1) : 0;
}

function clampAndStepValue(raw: number, min: number, max: number, step: number): number {
  const safeMin = Number.isFinite(min) ? min : 0;
  const safeMax = Number.isFinite(max) && max > safeMin ? max : safeMin + 1;
  const safeRaw = Number.isFinite(raw) ? raw : safeMin;
  const clamped = Math.min(safeMax, Math.max(safeMin, safeRaw));
  if (Number.isFinite(step) && step > 0) {
    const snapped = Math.round((clamped - safeMin) / step) * step + safeMin;
    const prec = Math.min(20, Math.max(getDecimalPrecision(step), getDecimalPrecision(safeMin)));
    const rounded = Number(snapped.toFixed(prec));
    return Number.isFinite(rounded) ? Math.min(safeMax, Math.max(safeMin, rounded)) : clamped;
  }
  return clamped;
}

function parseFiniteNumber(raw: string): number | null {
  if (!NUMERIC_TEXT_RE.test(raw)) return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * 暗房参数复合滑块（内置 `stacked`/`inline` 排版、双击与按钮复位、非默认高亮、点击输入、悬停滚轮微调与中点磁吸）。
 */
export const OrangeLabeledSlider = /*#__PURE__*/ React.forwardRef<HTMLDivElement, OrangeLabeledSliderProps>(
  (
    {
      label,
      value,
      min,
      max,
      step = 0.01,
      defaultValue = 0,
      detentFraction = 0.04,
      trackGradient,
      formatValue,
      parseValue,
      enableNumericInput = true,
      onChange,
      onCommit,
      onValueChange,
      onValueCommit,
      layout = 'stacked',
      disabled = false,
      className,
    },
    ref,
  ) => {
    const locale = useOrangeLocale();
    const safeMin = Number.isFinite(min) ? min : 0;
    const safeMax = Number.isFinite(max) && max > safeMin ? max : safeMin + 1;
    const safeStep = Number.isFinite(step) && step > 0 ? step : 0.01;
    const safeValue = Number.isFinite(value) ? Math.min(safeMax, Math.max(safeMin, value)) : safeMin;
    const safeDefault = Number.isFinite(defaultValue)
      ? Math.min(safeMax, Math.max(safeMin, defaultValue))
      : safeMin;
    const range = Math.abs(safeMax - safeMin);
    const isPercentMode = !formatValue && range <= 4;

    const display = formatValue
      ? formatValue(safeValue)
      : isPercentMode
        ? `${safeValue > 0 && safeMin < 0 ? '+' : ''}${Math.round(safeValue * 100)}`
        : `${Math.round(safeValue)}`;
    const hasZeroCenter = safeMin < 0 && safeMax > 0;
    const modThreshold = Math.min(0.004, safeStep * 0.5);
    const isModified = Math.abs(safeValue - safeDefault) > modThreshold;

    const [editing, setEditing] = React.useState(false);
    const [draft, setDraft] = React.useState('');
    const valuePillRef = React.useRef<HTMLElement | null>(null);
    const inputRef = React.useRef<HTMLInputElement | null>(null);
    const wheelCommitTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
    const startValueRef = React.useRef(safeValue);
    const closedByKeyRef = React.useRef(false);
    const dirtyRef = React.useRef(false);

    const clearWheelCommitTimer = () => {
      if (wheelCommitTimerRef.current !== null) {
        clearTimeout(wheelCommitTimerRef.current);
        wheelCommitTimerRef.current = null;
      }
    };

    const emitChange = (next: number) => {
      onValueChange?.(next);
      onChange?.(next);
    };

    const emitCommit = (next: number) => {
      onValueCommit?.(next);
      onCommit?.(next);
    };

    const latestRef = React.useRef({
      value: safeValue,
      min: safeMin,
      max: safeMax,
      step: safeStep,
      disabled,
      editing,
      onChange,
      onCommit,
      onValueChange,
      onValueCommit,
    });
    latestRef.current = {
      value: safeValue,
      min: safeMin,
      max: safeMax,
      step: safeStep,
      disabled,
      editing,
      onChange,
      onCommit,
      onValueChange,
      onValueCommit,
    };

    const formatDraft = (v: number): string => {
      const safeV = Number.isFinite(v) ? v : safeMin;
      if (parseValue) {
        return formatValue
          ? formatValue(safeV).replace(/^\+/, '').replace(/\s*(ev|%)$/i, '').trim()
          : String(Number(safeV.toFixed(Math.max(2, getDecimalPrecision(safeStep)))));
      }
      if (isPercentMode) {
        return String(Math.round(safeV * 100));
      }
      // Without parseValue, always prefill raw numeric value so formatted units cannot corrupt parsing
      return String(Number(safeV.toFixed(getDecimalPrecision(safeStep))));
    };

    const parseDraft = (raw: string): number | null => {
      const trimmed = raw.trim();
      if (!trimmed) return null;
      if (parseValue) {
        const parsed = parseValue(trimmed);
        return parsed !== null && Number.isFinite(parsed) ? parsed : null;
      }
      if (isPercentMode) {
        const cleaned = trimmed.replace(/\s*%$/, '');
        const parsed = parseFiniteNumber(cleaned);
        return parsed === null ? null : parsed / 100;
      }
      return parseFiniteNumber(trimmed);
    };

    const reset = () => {
      if (disabled) return;
      clearWheelCommitTimer();
      dirtyRef.current = false;
      setEditing(false);
      emitChange(safeDefault);
      emitCommit(safeDefault);
    };

    const openEditor = () => {
      if (disabled || !enableNumericInput) return;
      clearWheelCommitTimer();
      startValueRef.current = safeValue;
      closedByKeyRef.current = false;
      dirtyRef.current = false;
      setDraft(formatDraft(safeValue));
      setEditing(true);
    };

    const commitDraft = () => {
      clearWheelCommitTimer();
      const wasDirty = dirtyRef.current;
      dirtyRef.current = false;
      setEditing(false);
      if (!wasDirty) return;
      const parsed = parseDraft(draft);
      if (parsed === null) return;
      const next = clampAndStepValue(parsed, safeMin, safeMax, safeStep);
      emitChange(next);
      emitCommit(next);
    };

    const cancelDraft = () => {
      clearWheelCommitTimer();
      closedByKeyRef.current = true;
      const wasDirty = dirtyRef.current;
      dirtyRef.current = false;
      setEditing(false);
      if (wasDirty && Math.abs(latestRef.current.value - startValueRef.current) > Math.min(1e-9, safeStep * 0.1)) {
        emitChange(startValueRef.current);
      }
    };

    React.useEffect(() => {
      if (disabled) {
        clearWheelCommitTimer();
        setEditing(false);
      }
    }, [disabled]);

    React.useEffect(() => {
      if (!editing) return;
      const input = inputRef.current;
      if (input) {
        input.focus();
        input.select();
      }
    }, [editing]);

    React.useEffect(() => {
      if (!enableNumericInput || editing) return;
      const el = valuePillRef.current;
      if (!el) return;
      const handleWheel = (e: WheelEvent) => {
        const cur = latestRef.current;
        if (cur.disabled || cur.editing) return;
        if (!Number.isFinite(e.deltaY) || e.deltaY === 0) return;
        e.preventDefault();
        e.stopPropagation();
        const curRange = Math.abs(cur.max - cur.min);
        const baseStep = !e.shiftKey && curRange <= 4 && cur.step <= 0.01 ? cur.step * 5 : cur.step;
        const delta = e.deltaY < 0 ? baseStep : -baseStep;
        const next = clampAndStepValue(cur.value + delta, cur.min, cur.max, cur.step);
        if (Math.abs(next - cur.value) > Math.min(1e-9, cur.step * 0.1)) {
          cur.onValueChange?.(next);
          cur.onChange?.(next);
          clearWheelCommitTimer();
          wheelCommitTimerRef.current = setTimeout(() => {
            wheelCommitTimerRef.current = null;
            latestRef.current.onValueCommit?.(next);
            latestRef.current.onCommit?.(next);
          }, 250);
        }
      };
      el.addEventListener('wheel', handleWheel, { passive: false });
      return () => {
        el.removeEventListener('wheel', handleWheel);
      };
    }, [enableNumericInput, editing, layout]);

    React.useEffect(() => {
      return () => {
        clearWheelCommitTimer();
      };
    }, []);

    const renderValueControl = (extraClass?: string) => {
      if (enableNumericInput && editing) {
        return (
          <input
            ref={inputRef}
            type="text"
            inputMode="decimal"
            aria-label={locale.slider.inputLabel(label)}
            value={draft}
            onChange={(e) => {
              dirtyRef.current = true;
              setDraft(e.target.value);
            }}
            onBlur={() => {
              if (closedByKeyRef.current) {
                closedByKeyRef.current = false;
                return;
              }
              commitDraft();
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                closedByKeyRef.current = true;
                commitDraft();
              } else if (e.key === 'Escape') {
                e.preventDefault();
                cancelDraft();
              } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                e.preventDefault();
                dirtyRef.current = true;
                const mult = e.shiftKey ? 10 : 1;
                const delta = (e.key === 'ArrowUp' ? 1 : -1) * safeStep * mult;
                const parsed = parseDraft(draft);
                const base = parsed === null ? safeValue : parsed;
                const next = clampAndStepValue(base + delta, safeMin, safeMax, safeStep);
                setDraft(formatDraft(next));
                emitChange(next);
              }
            }}
            className={cn(
              'h-5 w-14 rounded-md border border-[var(--orange-primary)] bg-[var(--orange-input-surface)] px-1 text-right text-[11px] font-medium tabular-nums text-[var(--orange-text-primary)] outline-none',
              extraClass,
            )}
          />
        );
      }

      if (enableNumericInput && !disabled) {
        return (
          <button
            ref={valuePillRef as React.RefObject<HTMLButtonElement>}
            type="button"
            onClick={openEditor}
            title={locale.slider.hintWheel}
            aria-label={locale.slider.valueTrigger(label, display)}
            className={cn(
              'cursor-ns-resize rounded px-1 py-0.5 text-right text-[11px] font-medium tabular-nums whitespace-nowrap transition-colors hover:bg-[var(--orange-button-gray-fill)]',
              isModified ? 'text-[var(--orange-primary)]' : 'text-[var(--orange-text-primary)]',
              extraClass,
            )}
          >
            {display}
          </button>
        );
      }

      return (
        <span
          ref={valuePillRef as React.RefObject<HTMLSpanElement>}
          className={cn(
            'text-right text-[11px] font-medium tabular-nums whitespace-nowrap',
            isModified ? 'text-[var(--orange-primary)]' : 'text-[var(--orange-text-primary)]',
            extraClass,
          )}
        >
          {display}
        </span>
      );
    };

    const sliderNode = (
      <OrangeSlider
        value={safeValue}
        onValueChange={(next) => {
          clearWheelCommitTimer();
          emitChange(next);
        }}
        onValueCommit={(next) => {
          clearWheelCommitTimer();
          emitCommit(next);
        }}
        min={safeMin}
        max={safeMax}
        step={safeStep}
        disabled={disabled}
        bipolarCenter={hasZeroCenter ? 0 : undefined}
        detentFraction={detentFraction}
        onDoubleClickReset={reset}
        trackGradient={trackGradient}
        compact
        aria-label={label}
      />
    );

    if (layout === 'inline') {
      return (
        <div ref={ref} className={cn('flex h-8 select-none items-center gap-2', disabled && 'opacity-45', className)}>
          <span
            onDoubleClick={reset}
            title={locale.forms.resetValue}
            className={cn(
              'w-[62px] shrink-0 truncate text-left text-[11px] transition-colors',
              isModified
                ? 'font-medium text-[var(--orange-primary)]'
                : 'text-[var(--orange-text-secondary)] hover:text-[var(--orange-text-primary)]',
            )}
          >
            {label}
          </span>
          <div className="min-w-0 flex-1">{sliderNode}</div>
          <div className="flex min-w-[70px] shrink-0 items-center justify-end gap-0.5">
            {renderValueControl()}
            <span className="flex h-4 w-4 shrink-0 items-center justify-center">
              {isModified && !disabled && (
                <button
                  type="button"
                  onClick={reset}
                  title={locale.forms.resetValue}
                  aria-label={locale.slider.resetLabel(label)}
                  className="orange-press-toolbar rounded-full p-0.5 text-[var(--orange-text-tertiary)] hover:text-[var(--orange-primary)] transition-colors"
                >
                  <RotateCcw className="h-2.5 w-2.5" aria-hidden="true" />
                </button>
              )}
            </span>
          </div>
        </div>
      );
    }

    return (
      <div ref={ref} className={cn('select-none py-1', disabled && 'opacity-45', className)}>
        <div className="mb-1 flex items-center justify-between text-xs">
          <div className="flex items-center gap-1">
            <span
              onDoubleClick={reset}
              title={locale.forms.resetValue}
              className={cn(
                'transition-colors',
                isModified
                  ? 'font-medium text-[var(--orange-primary)]'
                  : 'text-[var(--orange-text-secondary)] hover:text-[var(--orange-text-primary)]',
              )}
            >
              {label}
            </span>
            {isModified && !disabled && (
              <button
                type="button"
                onClick={reset}
                title={locale.forms.resetValue}
                aria-label={locale.slider.resetLabel(label)}
                className="orange-press-toolbar rounded-full p-0.5 text-[var(--orange-text-tertiary)] hover:text-[var(--orange-primary)] transition-colors"
              >
                <RotateCcw className="h-2.5 w-2.5" aria-hidden="true" />
              </button>
            )}
          </div>
          {renderValueControl('text-xs')}
        </div>
        {sliderNode}
      </div>
    );
  },
);
OrangeLabeledSlider.displayName = 'OrangeLabeledSlider';
