import React, { useEffect, useId, useRef, useState } from 'react';
import * as SliderPrimitive from '@radix-ui/react-slider';
import { Minus, Plus, X } from 'lucide-react';
import { cn } from './cn.js';
import { useOrangeLocale } from '../theme/OrangeLocaleContext.js';
import { OrangeButton, type OrangeButtonProps } from './OrangeButton.js';
import { useControllableState, useFormReset } from './useControllableState.js';
import { useOrangeField } from './OrangeField.js';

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

export interface OrangeRadioGroupProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  options: OrangeRadioOption[];
  orientation?: 'vertical' | 'horizontal';
  name?: string;
  required?: boolean;
  disabled?: boolean;
}

export const OrangeRadioGroup = /*#__PURE__*/ React.forwardRef<HTMLDivElement, OrangeRadioGroupProps>(
  (
    {
      value,
      defaultValue = '',
      onValueChange,
      options,
      orientation = 'vertical',
      name,
      required,
      disabled,
      id,
      'aria-describedby': ariaDescribedBy,
      'aria-invalid': ariaInvalid,
      className,
      ...props
    },
    ref,
  ) => {
    const field = useOrangeField();
    const initialDefaultRef = useRef(defaultValue);
    const [currentValue, setCurrentValue] = useControllableState({
      value,
      defaultValue,
      onChange: onValueChange,
    });
    const localRef = useRef<HTMLDivElement | null>(null);
    const setGroupRef = (el: HTMLDivElement | null) => {
      localRef.current = el;
      if (typeof ref === 'function') ref(el);
      else if (ref) ref.current = el;
    };
    useFormReset(localRef, () => {
      if (value === undefined) setCurrentValue(initialDefaultRef.current);
    });
    const autoName = useId();
    const groupName = name ?? autoName;
    const resolvedDisabled = disabled ?? field?.disabled ?? false;
    const resolvedRequired = required ?? field?.required;
    const resolvedId = id ?? field?.id;
    const describedBy =
      [field?.describedBy, ariaDescribedBy].filter(Boolean).join(' ') || undefined;
    const resolvedInvalid = ariaInvalid ?? (field?.invalid ? true : undefined);

    return (
      <div
        ref={setGroupRef}
        id={resolvedId}
        role="radiogroup"
        aria-required={resolvedRequired || undefined}
        aria-describedby={describedBy}
        aria-invalid={resolvedInvalid}
        className={cn(
          'flex gap-2.5',
          orientation === 'vertical' ? 'flex-col' : 'flex-row flex-wrap',
          className,
        )}
        {...props}
      >
        {options.map((opt) => {
          const isDisabled = resolvedDisabled || opt.disabled;
          const selected = currentValue === opt.value;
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
                required={resolvedRequired}
                disabled={isDisabled}
                onChange={() => setCurrentValue(opt.value)}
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
  },
);
OrangeRadioGroup.displayName = 'OrangeRadioGroup';

export interface OrangeStepperProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  size?: 'sm' | 'md';
  name?: string;
}

export const OrangeStepper = /*#__PURE__*/ React.forwardRef<HTMLDivElement, OrangeStepperProps>(
  (
    {
      value,
      defaultValue,
      onValueChange,
      min = 0,
      max = 99,
      step = 1,
      disabled,
      size = 'md',
      name,
      id,
      className,
      'aria-label': ariaLabel,
      'aria-describedby': ariaDescribedBy,
      'aria-invalid': ariaInvalid,
      ...props
    },
    ref,
  ) => {
    const locale = useOrangeLocale();
    const field = useOrangeField();
    const resolvedDisabled = disabled ?? field?.disabled ?? false;
    const resolvedId = id ?? field?.id;
    const describedBy =
      [field?.describedBy, ariaDescribedBy].filter(Boolean).join(' ') || undefined;
    const resolvedInvalid = ariaInvalid ?? (field?.invalid ? true : undefined);
    const initialDefault = defaultValue ?? clampStepValue(min, min, max, step);
    const initialDefaultRef = useRef<number>(initialDefault);
    const [currentValue, setCurrentValue] = useControllableState<number>({
      value,
      defaultValue: initialDefault,
      onChange: onValueChange,
    });
    const localRef = useRef<HTMLDivElement | null>(null);
    const setStepperRef = (el: HTMLDivElement | null) => {
      localRef.current = el;
      if (typeof ref === 'function') ref(el);
      else if (ref) ref.current = el;
    };
    useFormReset(localRef, () => {
      if (value === undefined) {
        valueRef.current = initialDefaultRef.current;
        setCurrentValue(initialDefaultRef.current);
      }
    });
    const labelText = ariaLabel ?? locale.forms.stepGroup;
    const valueRef = useRef(currentValue);
    valueRef.current = currentValue;
    const configRef = useRef({ min, max, step, disabled: resolvedDisabled, setCurrentValue });
    configRef.current = { min, max, step, disabled: resolvedDisabled, setCurrentValue };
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
      if (resolvedDisabled || currentValue <= min || currentValue >= max) {
        stopRepeat();
        didRepeatRef.current = false;
      }
    }, [resolvedDisabled, currentValue, min, max]);

    const applyDelta = (deltaDir: -1 | 1) => {
      const cfg = configRef.current;
      if (cfg.disabled) {
        stopRepeat();
        didRepeatRef.current = false;
        return;
      }
      const next = clampStepValue(valueRef.current + deltaDir * cfg.step, cfg.min, cfg.max, cfg.step);
      if (next !== valueRef.current) {
        valueRef.current = next;
        cfg.setCurrentValue(next);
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

    const atMin = resolvedDisabled || currentValue <= min;
    const atMax = resolvedDisabled || currentValue >= max;

    const stepper = (
      <div
        ref={setStepperRef}
        id={resolvedId}
        role="group"
        aria-label={labelText}
        aria-describedby={describedBy}
        aria-invalid={resolvedInvalid}
        className={cn(
          'inline-flex items-center rounded-full bg-[var(--orange-input-surface)] p-1 select-none',
          size === 'sm' ? 'h-[var(--orange-control-h-sm)]' : 'h-[var(--orange-control-h-md)]',
          resolvedDisabled && 'opacity-45',
          className,
        )}
        {...props}
      >
        <button
          type="button"
          aria-label={locale.forms.decrement}
          disabled={atMin}
          onClick={() => handleClick(-1)}
          onPointerDown={(e) => startHold(-1, e)}
          onPointerUp={stopRepeat}
          onPointerLeave={stopRepeat}
          onPointerCancel={stopRepeat}
          onLostPointerCapture={stopRepeat}
          className="orange-hit-expand orange-press-button flex h-full aspect-square items-center justify-center rounded-full bg-[var(--orange-card-surface)] text-[var(--orange-text-primary)] shadow-xs disabled:pointer-events-none disabled:opacity-35"
        >
          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <span
          role="spinbutton"
          tabIndex={resolvedDisabled ? -1 : 0}
          aria-label={labelText}
          aria-valuenow={currentValue}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-disabled={resolvedDisabled || undefined}
          onKeyDown={(e) => {
            if (resolvedDisabled) return;
            if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
              e.preventDefault();
              applyDelta(1);
            } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
              e.preventDefault();
              applyDelta(-1);
            } else if (e.key === 'Home') {
              e.preventDefault();
              setCurrentValue(clampStepValue(min, min, max, step));
            } else if (e.key === 'End') {
              e.preventDefault();
              setCurrentValue(clampStepValue(max, min, max, step));
            }
          }}
          className="min-w-[40px] rounded-full px-2 text-center text-[14px] font-semibold tabular-nums text-[var(--orange-text-primary)]"
        >
          {currentValue}
        </span>
        <button
          type="button"
          aria-label={locale.forms.increment}
          disabled={atMax}
          onClick={() => handleClick(1)}
          onPointerDown={(e) => startHold(1, e)}
          onPointerUp={stopRepeat}
          onPointerLeave={stopRepeat}
          onPointerCancel={stopRepeat}
          onLostPointerCapture={stopRepeat}
          className="orange-hit-expand orange-press-button flex h-full aspect-square items-center justify-center rounded-full bg-[var(--orange-card-surface)] text-[var(--orange-text-primary)] shadow-xs disabled:pointer-events-none disabled:opacity-35"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    );

    if (name === undefined) return stepper;
    return (
      <>
        <input type="hidden" name={name} value={currentValue} disabled={resolvedDisabled} />
        {stepper}
      </>
    );
  },
);
OrangeStepper.displayName = 'OrangeStepper';

export interface OrangeRangeSliderProps
  extends Omit<
    React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root>,
    'value' | 'defaultValue' | 'onValueChange' | 'onValueCommit'
  > {
  value?: [number, number];
  defaultValue?: [number, number];
  onValueChange?: (value: [number, number]) => void;
  onValueCommit?: (value: [number, number]) => void;
  startLabel?: string;
  endLabel?: string;
}

export const OrangeRangeSlider = /*#__PURE__*/ React.forwardRef<HTMLSpanElement, OrangeRangeSliderProps>(
  (
    {
      value,
      defaultValue,
      onValueChange,
      onValueCommit,
      min = 0,
      max = 100,
      step = 1,
      minStepsBetweenThumbs = 1,
      disabled,
      name,
      id,
      startLabel,
      endLabel,
      'aria-describedby': ariaDescribedBy,
      'aria-invalid': ariaInvalid,
      className,
      ...props
    },
    ref,
  ) => {
    const locale = useOrangeLocale();
    const field = useOrangeField();
    const safeMin = Number.isFinite(min) ? min : 0;
    const safeMax = Number.isFinite(max) && max > safeMin ? max : safeMin + 100;
    const initialDefault: [number, number] = defaultValue ?? [safeMin, safeMax];
    const initialDefaultRef = useRef<[number, number]>(initialDefault);
    const [currentValue, setCurrentValue] = useControllableState<[number, number]>({
      value,
      defaultValue: initialDefault,
      onChange: onValueChange,
    });
    const localRef = useRef<HTMLSpanElement | null>(null);
    const setSliderRef = (el: HTMLSpanElement | null) => {
      localRef.current = el;
      if (typeof ref === 'function') ref(el);
      else if (ref) ref.current = el;
    };
    useFormReset(localRef, () => {
      if (value === undefined) setCurrentValue(initialDefaultRef.current);
    });
    const resolvedDisabled = disabled ?? field?.disabled;
    const resolvedId = id ?? field?.id;
    const describedBy =
      [field?.describedBy, ariaDescribedBy].filter(Boolean).join(' ') || undefined;
    const resolvedInvalid = ariaInvalid ?? (field?.invalid ? true : undefined);
    const rawA = Number.isFinite(currentValue[0])
      ? Math.min(safeMax, Math.max(safeMin, currentValue[0]))
      : safeMin;
    const rawB = Number.isFinite(currentValue[1])
      ? Math.min(safeMax, Math.max(safeMin, currentValue[1]))
      : safeMax;
    const safeValue: [number, number] = rawA <= rawB ? [rawA, rawB] : [rawB, rawA];

    const slider = (
      <SliderPrimitive.Root
        ref={setSliderRef}
        id={resolvedId}
        value={safeValue}
        onValueChange={(vals) => {
          if (vals.length >= 2 && Number.isFinite(vals[0]) && Number.isFinite(vals[1])) {
            setCurrentValue(vals[0] <= vals[1] ? [vals[0], vals[1]] : [vals[1], vals[0]]);
          }
        }}
        onValueCommit={(vals) => {
          if (vals.length >= 2 && Number.isFinite(vals[0]) && Number.isFinite(vals[1])) {
            onValueCommit?.(vals[0] <= vals[1] ? [vals[0], vals[1]] : [vals[1], vals[0]]);
          }
        }}
        min={safeMin}
        max={safeMax}
        step={step}
        minStepsBetweenThumbs={minStepsBetweenThumbs}
        disabled={resolvedDisabled}
        className={cn(
          'relative flex min-h-[max(28px,var(--orange-target-min))] w-full touch-none select-none items-center',
          resolvedDisabled && 'opacity-45',
          className,
        )}
        {...props}
      >
        <SliderPrimitive.Track className="relative h-[8px] w-full grow overflow-hidden rounded-full bg-[var(--orange-slider-track)]">
          <SliderPrimitive.Range className="absolute h-full rounded-full bg-[var(--orange-slider-active)]" />
        </SliderPrimitive.Track>
        <SliderPrimitive.Thumb
          aria-label={startLabel ?? locale.forms.minThumb}
          aria-describedby={describedBy}
          aria-invalid={resolvedInvalid}
          className="block h-[22px] w-[22px] rounded-full border-2 border-[var(--orange-primary)] bg-[var(--orange-slider-thumb)] shadow-[0_2px_8px_rgba(0,0,0,0.28)] transition-transform hover:scale-105 active:scale-110"
        />
        <SliderPrimitive.Thumb
          aria-label={endLabel ?? locale.forms.maxThumb}
          aria-describedby={describedBy}
          aria-invalid={resolvedInvalid}
          className="block h-[22px] w-[22px] rounded-full border-2 border-[var(--orange-primary)] bg-[var(--orange-slider-thumb)] shadow-[0_2px_8px_rgba(0,0,0,0.28)] transition-transform hover:scale-105 active:scale-110"
        />
      </SliderPrimitive.Root>
    );

    if (name === undefined) return slider;
    return (
      <>
        <input
          type="hidden"
          name={name}
          value={`${safeValue[0]},${safeValue[1]}`}
          disabled={resolvedDisabled}
        />
        {slider}
      </>
    );
  },
);
OrangeRangeSlider.displayName = 'OrangeRangeSlider';

export interface OrangeOtpFieldProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  length?: number;
  masked?: boolean;
  disabled?: boolean;
  required?: boolean;
  name?: string;
  error?: string;
  onComplete?: (code: string) => void;
}

export const OrangeOtpField = /*#__PURE__*/ React.forwardRef<HTMLDivElement, OrangeOtpFieldProps>(
  (
    {
      value,
      defaultValue = '',
      onValueChange,
      length = 6,
      masked = false,
      disabled,
      required,
      name,
      id,
      error,
      onComplete,
      'aria-label': ariaLabel,
      'aria-describedby': ariaDescribedBy,
      'aria-invalid': ariaInvalid,
      className,
      ...props
    },
    ref,
  ) => {
    const locale = useOrangeLocale();
    const field = useOrangeField();
    const initialDefaultRef = useRef(defaultValue);
    const [currentValue, setCurrentValue] = useControllableState({
      value,
      defaultValue,
      onChange: onValueChange,
    });
    const localRef = useRef<HTMLDivElement | null>(null);
    const setRootRef = (el: HTMLDivElement | null) => {
      localRef.current = el;
      if (typeof ref === 'function') ref(el);
      else if (ref) ref.current = el;
    };
    const resolvedDisabled = disabled ?? field?.disabled ?? false;
    const resolvedRequired = required ?? field?.required;
    const isInvalid = Boolean(error) || Boolean(field?.invalid);
    const resolvedAriaInvalid = error
      ? true
      : ariaInvalid ?? (field?.invalid ? true : undefined);
    const safeLen = Math.max(1, Math.floor(length));
    const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
    const isComposingRef = useRef(false);
    const compositionEndGuardRef = useRef(false);
    const compTimerRef = useRef<number | null>(null);
    const [composing, setComposing] = useState<{ idx: number; text: string } | null>(null);
    useFormReset(localRef, () => {
      if (value === undefined) {
        setCurrentValue(initialDefaultRef.current);
        setComposing(null);
      }
    });
    const errorId = useId();
    const describedBy =
      [field?.describedBy, ariaDescribedBy, error ? errorId : undefined].filter(Boolean).join(' ') ||
      undefined;

    useEffect(() => {
      return () => {
        if (compTimerRef.current !== null && typeof window !== 'undefined') {
          window.clearTimeout(compTimerRef.current);
          compTimerRef.current = null;
        }
      };
    }, []);

    // Derive slots directly from value so UI never drifts from value on sparse delete/paste
    const cleanValue = parseOtpPaste(currentValue, safeLen);
    const slots = syncOtpSlots(cleanValue, safeLen);

    const commit = (nextSlots: string[], focusIdx?: number) => {
      const joined = nextSlots.join('').slice(0, safeLen);
      setCurrentValue(joined);
      if (joined.length === safeLen) {
        onComplete?.(joined);
      }
      if (focusIdx !== undefined) {
        const clamped = Math.max(0, Math.min(safeLen - 1, Math.min(focusIdx, joined.length)));
        inputRefs.current[clamped]?.focus();
      }
    };

    const applyDistributedInput = (startIdx: number, rawText: string) => {
      const clean = parseOtpPaste(rawText, safeLen);
      if (!clean) {
        commit(applyOtpSlotChange(slots, startIdx, ''));
        return;
      }
      if (clean.length === 1) {
        const nextSlots = applyOtpSlotChange(slots, startIdx, clean);
        commit(nextSlots, startIdx + 1);
        return;
      }
      // Distribute multi-character payloads (OS SMS autofill / overwrite)
      const nextSlots = clean.length >= safeLen ? syncOtpSlots(clean, safeLen) : [...slots];
      if (clean.length < safeLen) {
        for (let i = 0; i < clean.length && startIdx + i < safeLen; i++) {
          nextSlots[startIdx + i] = clean[i];
        }
      }
      commit(nextSlots, clean.length >= safeLen ? safeLen - 1 : startIdx + clean.length);
    };

    const scheduleClearCompositionGuard = () => {
      compositionEndGuardRef.current = true;
      if (compTimerRef.current !== null && typeof window !== 'undefined') {
        window.clearTimeout(compTimerRef.current);
      }
      if (typeof window !== 'undefined') {
        compTimerRef.current = window.setTimeout(() => {
          compTimerRef.current = null;
          compositionEndGuardRef.current = false;
        }, 0);
      } else {
        compositionEndGuardRef.current = false;
      }
    };

    return (
      <div ref={setRootRef} className={cn('flex flex-col gap-1.5', className)} {...props}>
        {name !== undefined && (
          <input type="hidden" name={name} value={cleanValue} disabled={resolvedDisabled} />
        )}
        <div
          role="group"
          aria-label={ariaLabel ?? locale.forms.otpGroup}
          aria-describedby={describedBy}
          className="flex items-center gap-2"
        >
          {slots.map((char, idx) => {
            const displayVal = composing && composing.idx === idx ? composing.text : char;
            const slotAriaLabel = locale.forms.otpDigitLabel(idx + 1, safeLen);
            return (
              <input
                key={idx}
                id={idx === 0 ? (id ?? field?.id) : undefined}
                ref={(el) => {
                  inputRefs.current[idx] = el;
                }}
                type={masked ? 'password' : 'text'}
                inputMode="numeric"
                autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                aria-label={slotAriaLabel}
                aria-invalid={resolvedAriaInvalid}
                required={resolvedRequired}
                disabled={resolvedDisabled}
                value={displayVal}
                onFocus={(e) => e.currentTarget.select()}
                onCompositionStart={() => {
                  isComposingRef.current = true;
                  setComposing({ idx, text: char });
                }}
                onCompositionEnd={(e) => {
                  isComposingRef.current = false;
                  const text = e.currentTarget.value;
                  setComposing(null);
                  scheduleClearCompositionGuard();
                  if (char && text.length === 2 && text.startsWith(char)) {
                    applyDistributedInput(idx, text.slice(1));
                  } else if (char && text.length === 2 && text.endsWith(char)) {
                    applyDistributedInput(idx, text.slice(0, 1));
                  } else {
                    applyDistributedInput(idx, text);
                  }
                }}
                onChange={(e) => {
                  const incoming = e.target.value;
                  const native = e.nativeEvent as InputEvent;
                  if (isComposingRef.current || native.isComposing) {
                    setComposing({ idx, text: incoming });
                    return;
                  }
                  if (char && incoming.length === 2 && incoming.startsWith(char)) {
                    applyDistributedInput(idx, incoming.slice(1));
                    return;
                  }
                  if (char && incoming.length === 2 && incoming.endsWith(char)) {
                    applyDistributedInput(idx, incoming.slice(0, 1));
                    return;
                  }
                  applyDistributedInput(idx, incoming);
                }}
                onKeyDown={(e) => {
                  if (
                    isComposingRef.current ||
                    compositionEndGuardRef.current ||
                    e.nativeEvent.isComposing ||
                    e.keyCode === 229
                  ) {
                    return;
                  }
                  if (e.key === 'Backspace') {
                    e.preventDefault();
                    if (slots[idx]) {
                      commit(applyOtpSlotChange(slots, idx, ''));
                    } else if (idx > 0) {
                      commit(applyOtpSlotChange(slots, idx - 1, ''), idx - 1);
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
                  if (pasted.length >= safeLen) {
                    commit(syncOtpSlots(pasted, safeLen), safeLen - 1);
                    return;
                  }
                  const nextSlots = [...slots];
                  for (let i = 0; i < pasted.length && idx + i < safeLen; i++) {
                    nextSlots[idx + i] = pasted[i];
                  }
                  commit(nextSlots, idx + pasted.length);
                }}
                className={cn(
                  'h-[var(--orange-control-h-md)] w-10 rounded-[12px] border bg-[var(--orange-input-surface)] text-center text-[17px] font-semibold tabular-nums text-[var(--orange-text-primary)] transition-colors focus-visible:outline-none',
                  'disabled:cursor-not-allowed disabled:opacity-45',
                  isInvalid
                    ? 'border-[var(--orange-destructive)] focus:ring-2 focus:ring-[var(--orange-destructive)]/25'
                    : 'border-transparent focus:border-[var(--orange-primary)] focus:ring-2 focus:ring-[var(--orange-primary)]/20',
                )}
              />
            );
          })}
        </div>
        {error && (
          <span id={errorId} role="alert" className="text-[12px] text-[var(--orange-destructive)]">
            {error}
          </span>
        )}
      </div>
    );
  },
);
OrangeOtpField.displayName = 'OrangeOtpField';

export interface OrangeTagInputProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  tags?: string[];
  defaultTags?: string[];
  onTagsChange?: (tags: string[]) => void;
  placeholder?: string;
  maxTags?: number;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  name?: string;
  error?: string;
}

const EMPTY_TAGS: string[] = [];

export const OrangeTagInput = /*#__PURE__*/ React.forwardRef<HTMLDivElement, OrangeTagInputProps>(
  (
    {
      tags,
      defaultTags,
      onTagsChange,
      placeholder,
      maxTags,
      disabled,
      readOnly = false,
      required,
      name,
      id,
      error,
      'aria-label': ariaLabel,
      'aria-describedby': ariaDescribedBy,
      'aria-invalid': ariaInvalid,
      className,
      ...props
    },
    ref,
  ) => {
    const locale = useOrangeLocale();
    const field = useOrangeField();
    const initialTagsRef = useRef<string[]>(defaultTags ?? EMPTY_TAGS);
    const [currentTags, setCurrentTags] = useControllableState<string[]>({
      value: tags,
      defaultValue: defaultTags ?? EMPTY_TAGS,
      onChange: onTagsChange,
    });
    const localRef = useRef<HTMLDivElement | null>(null);
    const setRootRef = (el: HTMLDivElement | null) => {
      localRef.current = el;
      if (typeof ref === 'function') ref(el);
      else if (ref) ref.current = el;
    };
    const resolvedDisabled = disabled ?? field?.disabled ?? false;
    const resolvedRequired = required ?? field?.required;
    const isInvalid = Boolean(error) || Boolean(field?.invalid);
    const resolvedAriaInvalid = error
      ? true
      : ariaInvalid ?? (field?.invalid ? true : undefined);
    const resolvedPlaceholder = placeholder ?? locale.forms.tagPlaceholder;
    const [draft, setDraft] = useState('');
    const inputRef = useRef<HTMLInputElement | null>(null);
    useFormReset(localRef, () => {
      if (tags === undefined) {
        setCurrentTags(initialTagsRef.current);
        setDraft('');
      }
    });
    const isComposingRef = useRef(false);
    const compositionEndGuardRef = useRef(false);
    const compTimerRef = useRef<number | null>(null);
    const errorId = useId();
    const describedBy =
      [field?.describedBy, ariaDescribedBy, error ? errorId : undefined].filter(Boolean).join(' ') ||
      undefined;
    const isInteractive = !resolvedDisabled && !readOnly;
    const atLimit = maxTags !== undefined && currentTags.length >= maxTags;

    useEffect(() => {
      return () => {
        if (compTimerRef.current !== null && typeof window !== 'undefined') {
          window.clearTimeout(compTimerRef.current);
          compTimerRef.current = null;
        }
      };
    }, []);

    const commitDraft = () => {
      if (!isInteractive || atLimit || !draft.trim()) return;
      const next = normalizeTagList(currentTags, draft, maxTags);
      if (next !== currentTags) {
        setCurrentTags(next);
      }
      setDraft('');
    };

    return (
      <div ref={setRootRef} className={cn('flex flex-col gap-1.5', className)} {...props}>
        {name !== undefined && (
          <input
            type="hidden"
            name={name}
            value={currentTags.join(',')}
            disabled={resolvedDisabled}
          />
        )}
        <div
          onClick={() => {
            if (!resolvedDisabled) inputRef.current?.focus();
          }}
          className={cn(
            'flex min-h-[var(--orange-control-h-md)] flex-wrap items-center gap-1.5 rounded-[12px] border bg-[var(--orange-input-surface)] px-2.5 py-1.5',
            isInvalid
              ? 'border-[var(--orange-destructive)] focus-within:ring-2 focus-within:ring-[var(--orange-destructive)]/25'
              : 'border-transparent focus-within:border-[var(--orange-primary)] focus-within:ring-2 focus-within:ring-[var(--orange-primary)]/20',
            resolvedDisabled && 'pointer-events-none opacity-45',
          )}
        >
          {currentTags.map((tag, idx) => (
            <span
              key={`${tag}-${idx}`}
              className="inline-flex h-7 items-center gap-1 rounded-full bg-[var(--orange-card-surface)] px-2.5 text-[12px] font-medium text-[var(--orange-text-primary)] shadow-2xs"
            >
              <span>{tag}</span>
              {isInteractive && (
                <button
                  type="button"
                  aria-label={locale.forms.removeTag(tag)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={(e) => {
                    e.stopPropagation();
                    setCurrentTags(currentTags.filter((_, i) => i !== idx));
                  }}
                  className="orange-hit-expand flex h-4 w-4 items-center justify-center rounded-full text-[var(--orange-text-tertiary)] hover:bg-[var(--orange-button-gray-fill)] hover:text-[var(--orange-text-primary)]"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              )}
            </span>
          ))}
          <input
            ref={inputRef}
            id={id ?? field?.id}
            type="text"
            aria-label={ariaLabel ?? locale.forms.tagInputGroup}
            aria-invalid={resolvedAriaInvalid}
            aria-describedby={describedBy}
            required={resolvedRequired && currentTags.length === 0}
            disabled={resolvedDisabled}
            readOnly={readOnly || atLimit}
            value={draft}
            onCompositionStart={() => {
              isComposingRef.current = true;
            }}
            onCompositionEnd={(e) => {
              isComposingRef.current = false;
              setDraft(e.currentTarget.value);
              compositionEndGuardRef.current = true;
              if (compTimerRef.current !== null && typeof window !== 'undefined') {
                window.clearTimeout(compTimerRef.current);
              }
              if (typeof window !== 'undefined') {
                compTimerRef.current = window.setTimeout(() => {
                  compTimerRef.current = null;
                  compositionEndGuardRef.current = false;
                }, 0);
              } else {
                compositionEndGuardRef.current = false;
              }
            }}
            onChange={(e) => {
              if (!isInteractive || atLimit) return;
              const native = e.nativeEvent as InputEvent;
              const val = e.target.value;
              if (!isComposingRef.current && !native.isComposing && /[,\n，]/.test(val)) {
                const next = normalizeTagList(currentTags, val, maxTags);
                if (next !== currentTags) setCurrentTags(next);
                setDraft('');
              } else {
                setDraft(val);
              }
            }}
            onKeyDown={(e) => {
              if (
                isComposingRef.current ||
                compositionEndGuardRef.current ||
                e.nativeEvent.isComposing ||
                e.keyCode === 229
              ) {
                return;
              }
              if (e.key === 'Enter') {
                e.preventDefault();
                commitDraft();
              } else if (e.key === 'Backspace' && isInteractive && !draft && currentTags.length > 0) {
                setCurrentTags(currentTags.slice(0, -1));
              }
            }}
            onBlur={commitDraft}
            placeholder={currentTags.length === 0 && !atLimit ? resolvedPlaceholder : ''}
            className="min-w-[64px] flex-1 bg-transparent py-1 text-[13px] text-[var(--orange-text-primary)] placeholder:text-[var(--orange-text-hint)] focus-visible:outline-none"
          />
        </div>
        {error && (
          <span id={errorId} role="alert" className="text-[12px] text-[var(--orange-destructive)]">
            {error}
          </span>
        )}
      </div>
    );
  },
);
OrangeTagInput.displayName = 'OrangeTagInput';

export interface OrangeCountdownButtonProps
  extends Omit<OrangeButtonProps, 'onClick' | 'children'> {
  seconds?: number;
  onTrigger?: () => boolean | void | Promise<boolean | void>;
  idleLabel?: string;
  countingLabel?: (remaining: number) => string;
}

export const OrangeCountdownButton = /*#__PURE__*/ React.forwardRef<HTMLButtonElement, OrangeCountdownButtonProps>(
  (
    {
      seconds = 60,
      onTrigger,
      idleLabel,
      countingLabel,
      variant = 'tonal',
      size = 'md',
      loading = false,
      disabled = false,
      className,
      ...props
    },
    ref,
  ) => {
    const locale = useOrangeLocale();
    const resolvedIdleLabel = idleLabel ?? locale.forms.sendCode;
    const formatCounting = countingLabel ?? locale.forms.resendAfter;
    const [endAt, setEndAt] = useState<number | null>(null);
    const [remaining, setRemaining] = useState(0);
    const [pending, setPending] = useState(false);
    const mountedRef = useRef(true);

    useEffect(() => {
      mountedRef.current = true;
      return () => {
        mountedRef.current = false;
      };
    }, []);

    useEffect(() => {
      if (endAt === null) return;
      const sync = () => {
        const left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
        setRemaining(left);
        if (left === 0) {
          setEndAt(null);
        }
      };
      sync();
      const timer = window.setInterval(sync, 250);
      const onVisibility = () => {
        if (document.visibilityState === 'visible') sync();
      };
      document.addEventListener('visibilitychange', onVisibility);
      return () => {
        window.clearInterval(timer);
        document.removeEventListener('visibilitychange', onVisibility);
      };
    }, [endAt]);

    const handleClick = async () => {
      if (remaining > 0 || disabled || loading || pending) return;
      const safeSeconds = Number.isFinite(seconds) && seconds >= 1 ? Math.round(seconds) : 60;
      setPending(true);
      try {
        const res = await onTrigger?.();
        if (!mountedRef.current || res === false) return;
        setEndAt(Date.now() + safeSeconds * 1000);
        setRemaining(safeSeconds);
      } catch {
        // Allow immediate retry when async trigger rejects
      } finally {
        if (mountedRef.current) setPending(false);
      }
    };

    const isBusy = pending || loading;

    return (
      <OrangeButton
        ref={ref}
        variant={variant}
        size={size}
        loading={isBusy}
        disabled={disabled || isBusy || remaining > 0}
        onClick={handleClick}
        className={cn('tabular-nums', className)}
        {...props}
      >
        {remaining > 0 ? formatCounting(remaining) : resolvedIdleLabel}
      </OrangeButton>
    );
  },
);
OrangeCountdownButton.displayName = 'OrangeCountdownButton';

const STAR_PATH =
  'M12 2.4l2.92 5.92 6.53.95-4.72 4.6 1.11 6.51L12 17.3l-5.84 3.08 1.11-6.51-4.72-4.6 6.53-.95L12 2.4z';

export interface OrangeRatingBarProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  max?: number;
  allowHalf?: boolean;
  allowClear?: boolean;
  readOnly?: boolean;
  name?: string;
  size?: number;
}

export const OrangeRatingBar = /*#__PURE__*/ React.forwardRef<HTMLDivElement, OrangeRatingBarProps>(
  (
    {
      value,
      defaultValue = 0,
      onValueChange,
      max = 5,
      allowHalf = false,
      allowClear = false,
      readOnly = false,
      name,
      id,
      size = 22,
      className,
      'aria-label': ariaLabel,
      'aria-describedby': ariaDescribedBy,
      'aria-invalid': ariaInvalid,
      ...props
    },
    ref,
  ) => {
    const locale = useOrangeLocale();
    const field = useOrangeField();
    const initialDefaultRef = useRef<number>(defaultValue);
    const [currentValue, setCurrentValue] = useControllableState<number>({
      value,
      defaultValue,
      onChange: onValueChange,
    });
    const localRef = useRef<HTMLDivElement | null>(null);
    const setBarRef = (el: HTMLDivElement | null) => {
      localRef.current = el;
      if (typeof ref === 'function') ref(el);
      else if (ref) ref.current = el;
    };
    useFormReset(localRef, () => {
      if (value === undefined) setCurrentValue(initialDefaultRef.current);
    });
    const resolvedReadOnly = readOnly || Boolean(field?.disabled);
    const resolvedId = id ?? field?.id;
    const describedBy =
      [field?.describedBy, ariaDescribedBy].filter(Boolean).join(' ') || undefined;
    const resolvedInvalid = ariaInvalid ?? (field?.invalid ? true : undefined);
    const clipBaseId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
    const safeMax = Number.isFinite(max) && max >= 1 ? Math.floor(max) : 5;
    const safeValue = normalizeRating(currentValue, safeMax, allowHalf);
    const [hoverVal, setHoverVal] = useState<number | null>(null);
    const displayVal = hoverVal ?? safeValue;
    const stepVal = allowHalf ? 0.5 : 1;

    const pickFromStarEvent = (starIndex: number, e: React.MouseEvent<HTMLSpanElement>) => {
      if (!allowHalf) return starIndex;
      const rect = e.currentTarget.getBoundingClientRect();
      if (rect.width <= 0) return starIndex;
      const isLeftHalf = e.clientX - rect.left < rect.width / 2;
      return isLeftHalf ? starIndex - 0.5 : starIndex;
    };

    const hitPad = Math.max(4, Math.round((Math.max(size, 32) - size) / 2));

    const bar = (
      <div
        ref={setBarRef}
        id={resolvedId}
        role="slider"
        aria-label={ariaLabel ?? locale.forms.ratingLabel}
        aria-describedby={describedBy}
        aria-invalid={resolvedInvalid}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-valuenow={safeValue}
        aria-valuetext={locale.forms.ratingValue(safeValue, safeMax)}
        aria-readonly={resolvedReadOnly}
        tabIndex={resolvedReadOnly ? -1 : 0}
        onKeyDown={(e) => {
          if (resolvedReadOnly) return;
          if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
            e.preventDefault();
            setCurrentValue(normalizeRating(safeValue + stepVal, safeMax, allowHalf));
          } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
            e.preventDefault();
            setCurrentValue(normalizeRating(safeValue - stepVal, safeMax, allowHalf));
          } else if (e.key === 'Home') {
            e.preventDefault();
            setCurrentValue(0);
          } else if (e.key === 'End') {
            e.preventDefault();
            setCurrentValue(safeMax);
          }
        }}
        onPointerLeave={() => setHoverVal(null)}
        className={cn(
          'inline-flex items-center rounded-lg select-none',
          !resolvedReadOnly && 'cursor-pointer',
          field?.disabled && 'opacity-45',
          className,
        )}
        {...props}
      >
        {Array.from({ length: safeMax }, (_, idx) => {
          const starIndex = idx + 1;
          const fillRatio = Math.min(1, Math.max(0, displayVal - idx));
          const clipId = `${clipBaseId}-star-${idx}`;

          return (
            <span
              key={starIndex}
              aria-hidden="true"
              onPointerMove={(e) => {
                if (!resolvedReadOnly && e.pointerType !== 'touch') {
                  setHoverVal(pickFromStarEvent(starIndex, e));
                }
              }}
              onClick={(e) => {
                if (resolvedReadOnly) return;
                const picked = pickFromStarEvent(starIndex, e);
                setCurrentValue(allowClear && picked === safeValue ? 0 : picked);
              }}
              className={cn(
                'relative inline-flex items-center justify-center transition-transform',
                !resolvedReadOnly && 'min-h-[max(32px,var(--orange-target-min))] [@media(pointer:fine)]:min-h-0 hover:scale-110',
              )}
              style={{
                width: size + hitPad * 2,
                height: size + hitPad * 2,
              }}
            >
              <span className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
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
              </span>
            </span>
          );
        })}
      </div>
    );

    if (name === undefined) return bar;
    return (
      <>
        <input type="hidden" name={name} value={safeValue} disabled={Boolean(field?.disabled)} />
        {bar}
      </>
    );
  },
);
OrangeRatingBar.displayName = 'OrangeRatingBar';
