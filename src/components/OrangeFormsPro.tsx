import React, { useEffect, useId, useRef, useState } from 'react';
import * as SliderPrimitive from '@radix-ui/react-slider';
import { Minus, Plus, X } from 'lucide-react';
import { cn } from './cn.js';
import { OrangeButton, type OrangeButtonProps } from './OrangeButton.js';

function countDecimals(num: number): number {
  if (!Number.isFinite(num)) return 0;
  const str = num.toString().toLowerCase();
  if (str.includes('e-')) {
    const [base, exp] = str.split('e-');
    const frac = (base.split('.')[1] ?? '').length;
    return frac + Number.parseInt(exp, 10);
  }
  return (str.split('.')[1] ?? '').length;
}

export function clampStepValue(value: number, min: number, max: number, step: number): number {
  const safeMin = Number.isFinite(min) ? min : 0;
  const safeMax = Number.isFinite(max) && max >= safeMin ? max : safeMin;
  const safeStep = Number.isFinite(step) && step > 0 ? step : 1;
  const safeValue = Number.isFinite(value) ? value : safeMin;
  const clamped = Math.min(safeMax, Math.max(safeMin, safeValue));
  const decimals = Math.min(10, Math.max(countDecimals(safeStep), countDecimals(safeMin)));
  const snapped = Math.round((clamped - safeMin) / safeStep) * safeStep + safeMin;
  const bounded = Math.min(safeMax, Math.max(safeMin, snapped));
  return Number(bounded.toFixed(decimals));
}

export function normalizeTagList(tags: string[], incoming: string, maxTags?: number): string[] {
  const parts = incoming
    .split(/[,\n，]+/)
    .map((item) => item.trim())
    .filter(Boolean);
  if (parts.length === 0) return tags;

  const existing = new Set(tags.map((t) => t.toLowerCase()));
  const next = [...tags];
  let changed = false;
  for (const part of parts) {
    if (maxTags !== undefined && next.length >= maxTags) break;
    const key = part.toLowerCase();
    if (!existing.has(key)) {
      existing.add(key);
      next.push(part);
      changed = true;
    }
  }
  return changed ? next : tags;
}

export function parseOtpPaste(text: string, length: number): string {
  const clean = text.replace(/[^a-zA-Z0-9]/g, '');
  return clean.slice(0, Math.max(0, length));
}

export function syncOtpSlots(value: string, length: number): string[] {
  const safeLen = Math.max(1, length);
  return Array.from({ length: safeLen }, (_, idx) => value[idx] ?? '');
}

export function applyOtpSlotChange(slots: string[], index: number, char: string): string[] {
  const next = [...slots];
  if (index >= 0 && index < next.length) {
    next[index] = char;
  }
  return next;
}

export function normalizeRating(value: number, max: number, allowHalf: boolean): number {
  const safeMax = Number.isFinite(max) && max >= 1 ? max : 1;
  const safeVal = Number.isFinite(value) ? value : 0;
  const clamped = Math.min(safeMax, Math.max(0, safeVal));
  const step = allowHalf ? 0.5 : 1;
  return Number((Math.round(clamped / step) * step).toFixed(1));
}

export interface OrangeRadioOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

export interface OrangeRadioGroupProps {
  value: string;
  onValueChange: (value: string) => void;
  options: OrangeRadioOption[];
  orientation?: 'vertical' | 'horizontal';
  name?: string;
  disabled?: boolean;
  className?: string;
}

export function OrangeRadioGroup({
  value,
  onValueChange,
  options,
  orientation = 'vertical',
  name,
  disabled = false,
  className,
}: OrangeRadioGroupProps) {
  const autoName = useId();
  const groupName = name ?? autoName;

  return (
    <div
      role="radiogroup"
      className={cn(
        'flex gap-2.5',
        orientation === 'vertical' ? 'flex-col' : 'flex-row flex-wrap',
        className,
      )}
    >
      {options.map((opt) => {
        const isDisabled = disabled || opt.disabled;
        const selected = value === opt.value;
        return (
          <label
            key={opt.value}
            className={cn(
              'flex items-start gap-2.5 rounded-[12px] px-2.5 py-2 transition-colors select-none',
              'focus-within:ring-2 focus-within:ring-[var(--orange-primary)] focus-within:ring-offset-1',
              isDisabled
                ? 'cursor-not-allowed opacity-45'
                : 'cursor-pointer hover:bg-[var(--orange-button-gray-fill)]',
              selected && 'bg-[var(--orange-primary)]/8',
            )}
          >
            <input
              type="radio"
              name={groupName}
              value={opt.value}
              checked={selected}
              disabled={isDisabled}
              onChange={() => onValueChange(opt.value)}
              className="sr-only"
            />
            <span
              aria-hidden="true"
              className={cn(
                'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-[1.5px] transition-colors',
                selected
                  ? 'border-[var(--orange-primary)]'
                  : 'border-[var(--orange-checkbox-frame)]',
              )}
            >
              <span
                className={cn(
                  'h-2.5 w-2.5 rounded-full bg-[var(--orange-primary)] transition-transform duration-150',
                  selected ? 'scale-100' : 'scale-0',
                )}
              />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-medium leading-[20px] text-[var(--orange-text-primary)]">
                {opt.label}
              </span>
              {opt.description && (
                <span className="mt-0.5 block text-[12px] leading-[17px] text-[var(--orange-text-secondary)]">
                  {opt.description}
                </span>
              )}
            </span>
          </label>
        );
      })}
    </div>
  );
}

export interface OrangeStepperProps {
  value: number;
  onValueChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  size?: 'sm' | 'md';
  'aria-label'?: string;
  className?: string;
}

export function OrangeStepper({
  value,
  onValueChange,
  min = 0,
  max = 99,
  step = 1,
  disabled = false,
  size = 'md',
  className,
  ...props
}: OrangeStepperProps) {
  const valueRef = useRef(value);
  valueRef.current = value;
  const configRef = useRef({ min, max, step, disabled, onValueChange });
  configRef.current = { min, max, step, disabled, onValueChange };
  const delayTimerRef = useRef<number | null>(null);
  const repeatTimerRef = useRef<number | null>(null);
  const didRepeatRef = useRef(false);

  const stopRepeat = () => {
    if (delayTimerRef.current !== null) {
      window.clearTimeout(delayTimerRef.current);
      delayTimerRef.current = null;
    }
    if (repeatTimerRef.current !== null) {
      window.clearInterval(repeatTimerRef.current);
      repeatTimerRef.current = null;
    }
  };

  useEffect(() => stopRepeat, []);
  useEffect(() => {
    if (disabled || value <= min || value >= max) {
      stopRepeat();
    }
  }, [disabled, value, min, max]);

  const applyDelta = (deltaDir: -1 | 1) => {
    const cfg = configRef.current;
    if (cfg.disabled) {
      stopRepeat();
      return;
    }
    const next = clampStepValue(valueRef.current + deltaDir * cfg.step, cfg.min, cfg.max, cfg.step);
    if (next !== valueRef.current) {
      valueRef.current = next;
      cfg.onValueChange(next);
    }
    if ((deltaDir < 0 && next <= cfg.min) || (deltaDir > 0 && next >= cfg.max)) {
      stopRepeat();
    }
  };

  const startHold = (deltaDir: -1 | 1, e: React.PointerEvent<HTMLButtonElement>) => {
    if (configRef.current.disabled) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    didRepeatRef.current = false;
    stopRepeat();
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {
      // Ignore synthetic pointer events without active capture
    }
    delayTimerRef.current = window.setTimeout(() => {
      didRepeatRef.current = true;
      repeatTimerRef.current = window.setInterval(() => {
        applyDelta(deltaDir);
      }, 90);
    }, 360);
  };

  const handleClick = (deltaDir: -1 | 1) => {
    if (didRepeatRef.current) {
      didRepeatRef.current = false;
      return;
    }
    applyDelta(deltaDir);
  };

  const atMin = disabled || value <= min;
  const atMax = disabled || value >= max;

  return (
    <div
      role="group"
      aria-label={props['aria-label'] ?? '数值步进器'}
      className={cn(
        'inline-flex items-center rounded-full bg-[var(--orange-input-surface)] p-1 select-none',
        size === 'sm' ? 'h-[var(--orange-control-h-sm)]' : 'h-[var(--orange-control-h-md)]',
        disabled && 'opacity-45',
        className,
      )}
    >
      <button
        type="button"
        aria-label="减少"
        disabled={atMin}
        onClick={() => handleClick(-1)}
        onPointerDown={(e) => startHold(-1, e)}
        onPointerUp={stopRepeat}
        onPointerLeave={stopRepeat}
        onPointerCancel={stopRepeat}
        onLostPointerCapture={stopRepeat}
        className="orange-hit-expand orange-press-button flex h-7 w-7 items-center justify-center rounded-full bg-[var(--orange-card-surface)] text-[var(--orange-text-primary)] shadow-xs disabled:pointer-events-none disabled:opacity-35"
      >
        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      <span className="min-w-[40px] px-2 text-center text-[14px] font-semibold tabular-nums text-[var(--orange-text-primary)]">
        {value}
      </span>
      <button
        type="button"
        aria-label="增加"
        disabled={atMax}
        onClick={() => handleClick(1)}
        onPointerDown={(e) => startHold(1, e)}
        onPointerUp={stopRepeat}
        onPointerLeave={stopRepeat}
        onPointerCancel={stopRepeat}
        onLostPointerCapture={stopRepeat}
        className="orange-hit-expand orange-press-button flex h-7 w-7 items-center justify-center rounded-full bg-[var(--orange-card-surface)] text-[var(--orange-text-primary)] shadow-xs disabled:pointer-events-none disabled:opacity-35"
      >
        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}

export interface OrangeRangeSliderProps {
  value: [number, number];
  onValueChange: (value: [number, number]) => void;
  onValueCommit?: (value: [number, number]) => void;
  min?: number;
  max?: number;
  step?: number;
  minStepsBetweenThumbs?: number;
  disabled?: boolean;
  startLabel?: string;
  endLabel?: string;
  'aria-label'?: string;
  className?: string;
}

export function OrangeRangeSlider({
  value,
  onValueChange,
  onValueCommit,
  min = 0,
  max = 100,
  step = 1,
  minStepsBetweenThumbs = 1,
  disabled,
  startLabel = '区间起点',
  endLabel = '区间终点',
  className,
  ...props
}: OrangeRangeSliderProps) {
  return (
    <SliderPrimitive.Root
      value={value}
      onValueChange={(vals) => {
        if (vals.length >= 2) {
          onValueChange([vals[0], vals[1]]);
        }
      }}
      onValueCommit={(vals) => {
        if (vals.length >= 2) {
          onValueCommit?.([vals[0], vals[1]]);
        }
      }}
      min={min}
      max={max}
      step={step}
      minStepsBetweenThumbs={minStepsBetweenThumbs}
      disabled={disabled}
      className={cn(
        'relative flex min-h-[max(28px,var(--orange-target-min))] w-full touch-none select-none items-center',
        disabled && 'opacity-45',
        className,
      )}
      {...props}
    >
      <SliderPrimitive.Track className="relative h-[8px] w-full grow overflow-hidden rounded-full bg-[var(--orange-slider-track)]">
        <SliderPrimitive.Range className="absolute h-full rounded-full bg-[var(--orange-slider-active)]" />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb
        aria-label={startLabel}
        className="block h-[22px] w-[22px] rounded-full border border-[var(--orange-thumb-border)] bg-[var(--orange-slider-thumb)] shadow-[0_2px_8px_rgba(0,0,0,0.22)] transition-transform hover:scale-105 active:scale-110"
      />
      <SliderPrimitive.Thumb
        aria-label={endLabel}
        className="block h-[22px] w-[22px] rounded-full border border-[var(--orange-thumb-border)] bg-[var(--orange-slider-thumb)] shadow-[0_2px_8px_rgba(0,0,0,0.22)] transition-transform hover:scale-105 active:scale-110"
      />
    </SliderPrimitive.Root>
  );
}

export interface OrangeOtpFieldProps {
  value: string;
  onValueChange: (value: string) => void;
  length?: number;
  masked?: boolean;
  disabled?: boolean;
  error?: string;
  onComplete?: (code: string) => void;
  'aria-label'?: string;
  className?: string;
}

export function OrangeOtpField({
  value,
  onValueChange,
  length = 6,
  masked = false,
  disabled = false,
  error,
  onComplete,
  'aria-label': ariaLabel = '验证码输入',
  className,
}: OrangeOtpFieldProps) {
  const safeLen = Math.max(1, Math.floor(length));
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const [slots, setSlots] = useState<string[]>(() => syncOtpSlots(value, safeLen));
  const lastEmittedRef = useRef<string>(value);
  const errorId = useId();

  useEffect(() => {
    if (value !== lastEmittedRef.current || slots.length !== safeLen) {
      lastEmittedRef.current = value;
      setSlots(syncOtpSlots(value, safeLen));
    }
  }, [value, safeLen, slots.length]);

  const commit = (nextSlots: string[]) => {
    setSlots(nextSlots);
    const joined = nextSlots.join('');
    lastEmittedRef.current = joined;
    onValueChange(joined);
    if (nextSlots.every((c) => c.length === 1)) {
      onComplete?.(joined);
    }
  };

  const applyDistributedInput = (startIdx: number, rawText: string) => {
    const clean = parseOtpPaste(rawText, safeLen);
    if (!clean) {
      commit(applyOtpSlotChange(slots, startIdx, ''));
      return;
    }
    if (clean.length === 1) {
      commit(applyOtpSlotChange(slots, startIdx, clean));
      if (startIdx < safeLen - 1) {
        inputRefs.current[startIdx + 1]?.focus();
      }
      return;
    }
    // Distribute multi-character payloads (OS SMS autofill / overwrite)
    const nextSlots = [...slots];
    for (let i = 0; i < clean.length && startIdx + i < safeLen; i++) {
      nextSlots[startIdx + i] = clean[i];
    }
    commit(nextSlots);
    const focusIdx = Math.min(safeLen - 1, startIdx + clean.length);
    inputRefs.current[focusIdx]?.focus();
  };

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <div
        role="group"
        aria-label={ariaLabel}
        aria-describedby={error ? errorId : undefined}
        className="flex items-center gap-2"
      >
        {slots.map((char, idx) => (
          <input
            key={idx}
            ref={(el) => {
              inputRefs.current[idx] = el;
            }}
            type={masked ? 'password' : 'text'}
            inputMode="numeric"
            autoComplete={idx === 0 ? 'one-time-code' : 'off'}
            aria-label={`第 ${idx + 1} 位验证码`}
            aria-invalid={error ? true : undefined}
            disabled={disabled}
            value={char}
            onFocus={(e) => e.currentTarget.select()}
            onChange={(e) => {
              const incoming = e.target.value;
              // If user typed into an already filled slot without selection, keep the newly entered trailing char(s)
              if (char && incoming.length === 2 && incoming.startsWith(char)) {
                applyDistributedInput(idx, incoming.slice(1));
                return;
              }
              applyDistributedInput(idx, incoming);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Backspace') {
                e.preventDefault();
                if (slots[idx]) {
                  commit(applyOtpSlotChange(slots, idx, ''));
                } else if (idx > 0) {
                  commit(applyOtpSlotChange(slots, idx - 1, ''));
                  inputRefs.current[idx - 1]?.focus();
                }
              } else if (e.key === 'ArrowLeft' && idx > 0) {
                e.preventDefault();
                inputRefs.current[idx - 1]?.focus();
              } else if (e.key === 'ArrowRight' && idx < safeLen - 1) {
                e.preventDefault();
                inputRefs.current[idx + 1]?.focus();
              }
            }}
            onPaste={(e) => {
              e.preventDefault();
              const pasted = parseOtpPaste(e.clipboardData.getData('text'), safeLen);
              if (!pasted) return;
              const nextSlots = syncOtpSlots(pasted, safeLen);
              commit(nextSlots);
              const targetIdx = Math.min(safeLen - 1, pasted.length);
              inputRefs.current[targetIdx]?.focus();
            }}
            className={cn(
              'h-[var(--orange-control-h-md)] w-10 rounded-[12px] border bg-[var(--orange-input-surface)] text-center text-[17px] font-semibold tabular-nums text-[var(--orange-text-primary)] transition-colors focus-visible:outline-none',
              'disabled:cursor-not-allowed disabled:opacity-45',
              error
                ? 'border-[var(--orange-destructive)]'
                : 'border-transparent focus:border-[var(--orange-primary)]',
            )}
          />
        ))}
      </div>
      {error && (
        <span id={errorId} role="alert" className="text-[12px] text-[var(--orange-destructive)]">
          {error}
        </span>
      )}
    </div>
  );
}

export interface OrangeTagInputProps {
  tags: string[];
  onTagsChange: (tags: string[]) => void;
  placeholder?: string;
  maxTags?: number;
  disabled?: boolean;
  readOnly?: boolean;
  error?: string;
  'aria-label'?: string;
  className?: string;
}

export function OrangeTagInput({
  tags,
  onTagsChange,
  placeholder = '输入后回车添加',
  maxTags,
  disabled = false,
  readOnly = false,
  error,
  'aria-label': ariaLabel = '标签输入',
  className,
}: OrangeTagInputProps) {
  const [draft, setDraft] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);
  const errorId = useId();
  const isInteractive = !disabled && !readOnly;

  const commitDraft = () => {
    if (!isInteractive || !draft.trim()) return;
    const next = normalizeTagList(tags, draft, maxTags);
    if (next !== tags) {
      onTagsChange(next);
    }
    setDraft('');
  };

  const atLimit = maxTags !== undefined && tags.length >= maxTags;

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <div
        onClick={() => {
          if (isInteractive) inputRef.current?.focus();
        }}
        className={cn(
          'flex min-h-[var(--orange-control-h-md)] flex-wrap items-center gap-1.5 rounded-[12px] border bg-[var(--orange-input-surface)] px-2.5 py-1.5',
          error ? 'border-[var(--orange-destructive)]' : 'border-transparent focus-within:border-[var(--orange-primary)]',
          disabled && 'pointer-events-none opacity-45',
        )}
      >
        {tags.map((tag, idx) => (
          <span
            key={`${tag}-${idx}`}
            className="inline-flex h-7 items-center gap-1 rounded-full bg-[var(--orange-card-surface)] px-2.5 text-[12px] font-medium text-[var(--orange-text-primary)] shadow-2xs"
          >
            <span>{tag}</span>
            {isInteractive && (
              <button
                type="button"
                aria-label={`移除 ${tag}`}
                onMouseDown={(e) => e.preventDefault()}
                onClick={(e) => {
                  e.stopPropagation();
                  onTagsChange(tags.filter((_, i) => i !== idx));
                }}
                className="orange-hit-expand flex h-4 w-4 items-center justify-center rounded-full text-[var(--orange-text-tertiary)] hover:bg-[var(--orange-button-gray-fill)] hover:text-[var(--orange-text-primary)]"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            )}
          </span>
        ))}
        {!atLimit && isInteractive && (
          <input
            ref={inputRef}
            type="text"
            aria-label={ariaLabel}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            disabled={disabled}
            value={draft}
            onChange={(e) => {
              const native = e.nativeEvent as InputEvent;
              const val = e.target.value;
              if (!native.isComposing && /[,\n，]/.test(val)) {
                const next = normalizeTagList(tags, val, maxTags);
                if (next !== tags) onTagsChange(next);
                setDraft('');
              } else {
                setDraft(val);
              }
            }}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing) return;
              if (e.key === 'Enter') {
                e.preventDefault();
                commitDraft();
              } else if (e.key === 'Backspace' && !draft && tags.length > 0) {
                onTagsChange(tags.slice(0, -1));
              }
            }}
            onBlur={commitDraft}
            placeholder={tags.length === 0 ? placeholder : ''}
            className="min-w-[100px] flex-1 bg-transparent py-1 text-[13px] text-[var(--orange-text-primary)] placeholder:text-[var(--orange-text-hint)] focus-visible:outline-none"
          />
        )}
      </div>
      {error && (
        <span id={errorId} role="alert" className="text-[12px] text-[var(--orange-destructive)]">
          {error}
        </span>
      )}
    </div>
  );
}

export interface OrangeCountdownButtonProps
  extends Omit<OrangeButtonProps, 'onClick' | 'children'> {
  seconds?: number;
  onTrigger?: () => boolean | void | Promise<boolean | void>;
  idleLabel?: string;
  countingLabel?: (remaining: number) => string;
}

export function OrangeCountdownButton({
  seconds = 60,
  onTrigger,
  idleLabel = '获取验证码',
  countingLabel = (rem) => `${rem}s 后重发`,
  variant = 'tonal',
  size = 'md',
  disabled = false,
  className,
  ...props
}: OrangeCountdownButtonProps) {
  const [remaining, setRemaining] = useState(0);
  const [pending, setPending] = useState(false);
  const mountedRef = useRef(true);
  const isRunning = remaining > 0;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!isRunning) return;
    const timer = window.setInterval(() => {
      setRemaining((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isRunning]);

  const handleClick = async () => {
    if (remaining > 0 || disabled || pending) return;
    const safeSeconds = Number.isFinite(seconds) && seconds >= 1 ? Math.round(seconds) : 60;
    setPending(true);
    try {
      const res = await onTrigger?.();
      if (!mountedRef.current || res === false) return;
      setRemaining(safeSeconds);
    } catch {
      // Allow immediate retry when async trigger rejects
    } finally {
      if (mountedRef.current) setPending(false);
    }
  };

  return (
    <OrangeButton
      variant={variant}
      size={size}
      loading={pending}
      disabled={disabled || pending || remaining > 0}
      onClick={handleClick}
      className={cn('tabular-nums', className)}
      {...props}
    >
      {remaining > 0 ? countingLabel(remaining) : idleLabel}
    </OrangeButton>
  );
}

const STAR_PATH =
  'M12 2.4l2.92 5.92 6.53.95-4.72 4.6 1.11 6.51L12 17.3l-5.84 3.08 1.11-6.51-4.72-4.6 6.53-.95L12 2.4z';

export interface OrangeRatingBarProps {
  value: number;
  onValueChange?: (value: number) => void;
  max?: number;
  allowHalf?: boolean;
  allowClear?: boolean;
  readOnly?: boolean;
  size?: number;
  className?: string;
}

export function OrangeRatingBar({
  value,
  onValueChange,
  max = 5,
  allowHalf = false,
  allowClear = false,
  readOnly = false,
  size = 22,
  className,
}: OrangeRatingBarProps) {
  const clipBaseId = useId();
  const safeMax = Number.isFinite(max) && max >= 1 ? Math.floor(max) : 5;
  const safeValue = normalizeRating(value, safeMax, allowHalf);
  const [hoverVal, setHoverVal] = useState<number | null>(null);
  const displayVal = hoverVal ?? safeValue;
  const stepVal = allowHalf ? 0.5 : 1;

  return (
    <div
      role="slider"
      aria-label="评分"
      aria-valuemin={0}
      aria-valuemax={safeMax}
      aria-valuenow={safeValue}
      aria-readonly={readOnly}
      tabIndex={readOnly ? -1 : 0}
      onKeyDown={(e) => {
        if (readOnly || !onValueChange) return;
        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
          e.preventDefault();
          onValueChange(normalizeRating(safeValue + stepVal, safeMax, allowHalf));
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
          e.preventDefault();
          onValueChange(normalizeRating(safeValue - stepVal, safeMax, allowHalf));
        } else if (e.key === 'Home') {
          e.preventDefault();
          onValueChange(0);
        } else if (e.key === 'End') {
          e.preventDefault();
          onValueChange(safeMax);
        }
      }}
      onPointerLeave={() => setHoverVal(null)}
      className={cn('inline-flex items-center gap-1 rounded-lg select-none', className)}
    >
      {Array.from({ length: safeMax }, (_, idx) => {
        const starIndex = idx + 1;
        const fillRatio = Math.min(1, Math.max(0, displayVal - idx));
        const clipId = `${clipBaseId}-star-${idx}`;

        const pickValueFromPointer = (e: React.MouseEvent<HTMLButtonElement>) => {
          if (!allowHalf) return starIndex;
          const rect = e.currentTarget.getBoundingClientRect();
          if (rect.width <= 0) return starIndex;
          const isLeftHalf = e.clientX - rect.left < rect.width / 2;
          return isLeftHalf ? starIndex - 0.5 : starIndex;
        };

        return (
          <button
            key={starIndex}
            type="button"
            tabIndex={-1}
            disabled={readOnly}
            aria-label={`${starIndex} 星`}
            onPointerMove={(e) => {
              if (!readOnly && e.pointerType !== 'touch') {
                setHoverVal(pickValueFromPointer(e));
              }
            }}
            onClick={(e) => {
              if (readOnly || !onValueChange) return;
              const picked = pickValueFromPointer(e);
              onValueChange(allowClear && picked === safeValue ? 0 : picked);
            }}
            className={cn(
              'relative inline-flex items-center justify-center transition-transform',
              !readOnly && 'cursor-pointer hover:scale-110',
            )}
            style={{ width: size, height: size }}
          >
            <svg
              width={size}
              height={size}
              viewBox="0 0 24 24"
              aria-hidden="true"
              className="text-[var(--orange-divider)]"
            >
              <path fill="currentColor" d={STAR_PATH} />
            </svg>
            {fillRatio > 0 && (
              <svg
                width={size}
                height={size}
                viewBox="0 0 24 24"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 text-[var(--orange-warning)]"
              >
                <defs>
                  <clipPath id={clipId}>
                    <rect x="0" y="0" width={24 * fillRatio} height="24" />
                  </clipPath>
                </defs>
                <path clipPath={`url(#${clipId})`} fill="currentColor" d={STAR_PATH} />
              </svg>
            )}
          </button>
        );
      })}
    </div>
  );
}
