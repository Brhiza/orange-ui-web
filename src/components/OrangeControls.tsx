import React, { useLayoutEffect, useRef, useState } from 'react';
import * as SwitchPrimitive from '@radix-ui/react-switch';
import * as SliderPrimitive from '@radix-ui/react-slider';
import * as CheckboxPrimitive from '@radix-ui/react-checkbox';
import { Check, Minus } from 'lucide-react';
import { cn } from './cn.js';
import { useOrangeLocale } from '../theme/OrangeLocaleContext.js';
import { useControllableState, useFormReset } from './useControllableState.js';
import { useOrangeField } from './OrangeField.js';

export interface OrangeSwitchProps {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  label?: string;
  disabled?: boolean;
  required?: boolean;
  size?: 'sm' | 'md';
  name?: string;
  value?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: React.AriaAttributes['aria-invalid'];
  id?: string;
  className?: string;
}

/**
 * OriginOS 7 环形拇指开关（无框低饱和轨道 + 实底圆拇指 + 2.5px 变色描边环 + 按下微拉伸）。
 */
export const OrangeSwitch = /*#__PURE__*/ React.forwardRef<HTMLButtonElement, OrangeSwitchProps>(
  (
    {
      checked,
      defaultChecked,
      onCheckedChange,
      label,
      disabled,
      required,
      size = 'md',
      id,
      'aria-label': ariaLabel,
      'aria-describedby': ariaDescribedBy,
      'aria-invalid': ariaInvalid,
      className,
      ...props
    },
    ref,
  ) => {
    const field = useOrangeField();
    const autoId = React.useId();
    const controlId = id ?? field?.id ?? (label ? autoId : undefined);
    const resolvedDisabled = disabled ?? field?.disabled;
    const resolvedRequired = required ?? field?.required;
    const resolvedDescribedBy =
      [field?.describedBy, ariaDescribedBy].filter(Boolean).join(' ') || undefined;
    const resolvedInvalid = ariaInvalid ?? (field?.invalid ? true : undefined);
    const isSm = size === 'sm';

    const control = (
      <SwitchPrimitive.Root
        {...props}
        ref={ref}
        id={controlId}
        checked={checked}
        defaultChecked={defaultChecked}
        aria-label={ariaLabel ?? label}
        aria-describedby={resolvedDescribedBy}
        aria-invalid={resolvedInvalid}
        required={resolvedRequired || undefined}
        onCheckedChange={onCheckedChange}
        disabled={resolvedDisabled}
        className={cn(
          'group orange-hit-expand relative inline-flex shrink-0 cursor-pointer items-center rounded-full transition-colors',
          'disabled:cursor-not-allowed disabled:opacity-45',
          isSm ? 'h-[20px] w-[36px]' : 'h-[28px] w-[50px]',
          'bg-[var(--orange-switch-track-off)] data-[state=checked]:bg-[var(--orange-switch-track-on)]',
          !label && className,
        )}
      >
        <SwitchPrimitive.Thumb
          className={cn(
            'orange-switch-thumb pointer-events-none block rounded-full border-[2.5px] bg-[var(--orange-switch-thumb)] shadow-sm',
            isSm
              ? 'h-[16px] w-[16px] [--orange-switch-tx:translateX(2px)] data-[state=checked]:[--orange-switch-tx:translateX(18px)]'
              : 'h-[22px] w-[22px] [--orange-switch-tx:translateX(3px)] data-[state=checked]:[--orange-switch-tx:translateX(25px)]',
            '[transform:var(--orange-switch-tx)] group-active:group-[:not(:disabled)]:[transform:var(--orange-switch-tx)_scaleX(1.14)]',
            'border-[var(--orange-switch-ring-off)] data-[state=checked]:border-[var(--orange-switch-ring-on)]',
          )}
        />
      </SwitchPrimitive.Root>
    );

    if (!label) return control;
    return (
      <label
        htmlFor={controlId}
        className={cn(
          'inline-flex select-none items-center gap-2',
          resolvedDisabled ? 'cursor-not-allowed opacity-45' : 'cursor-pointer',
          className,
        )}
      >
        <span className="text-xs text-[var(--orange-text-secondary)]">{label}</span>
        {control}
      </label>
    );
  },
);
OrangeSwitch.displayName = 'OrangeSwitch';

/**
 * 双向滑块中心零点磁吸计算。
 */
export function applyBipolarDetent(
  value: number,
  min: number,
  max: number,
  center: number,
  detentFraction = 0.025,
): number {
  const span = max - min;
  if (!Number.isFinite(value) || span <= 0 || detentFraction <= 0) return value;
  const threshold = span * detentFraction;
  return Math.abs(value - center) <= threshold + 1e-6 ? center : value;
}

export interface OrangeSliderProps {
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  onValueCommit?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  bipolarCenter?: number;
  detentFraction?: number;
  showStepTicks?: boolean;
  onDoubleClickReset?: () => void;
  trackGradient?: string;
  compact?: boolean;
  id?: string;
  name?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: React.AriaAttributes['aria-invalid'];
  className?: string;
}

const SLIDER_NAV_KEYS = new Set([
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'PageUp',
  'PageDown',
  'Home',
  'End',
]);

/**
 * OriginOS 7 滑块（支持标准 `8px` 与紧凑暗房模式、双向中点展开、指针零点磁吸、键盘无障碍步进、离散刻度点与松手提交）。
 */
export const OrangeSlider = /*#__PURE__*/ React.forwardRef<HTMLSpanElement, OrangeSliderProps>(
  (
    {
      value,
      defaultValue,
      onValueChange,
      onValueCommit,
      min = 0,
      max = 100,
      step = 1,
      disabled,
      bipolarCenter,
      detentFraction = 0.025,
      showStepTicks = false,
      onDoubleClickReset,
      trackGradient,
      compact = false,
      id,
      name,
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledBy,
      'aria-describedby': ariaDescribedBy,
      'aria-invalid': ariaInvalid,
      className,
    },
    ref,
  ) => {
    const field = useOrangeField();
    const safeMin = Number.isFinite(min) ? min : 0;
    const safeMax = Number.isFinite(max) && max > safeMin ? max : safeMin + 100;
    const initialDefaultRef = useRef<number>(defaultValue ?? safeMin);
    const [currentValue, setCurrentValue] = useControllableState<number>({
      value,
      defaultValue: defaultValue ?? safeMin,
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
    const resolvedDescribedBy =
      [field?.describedBy, ariaDescribedBy].filter(Boolean).join(' ') || undefined;
    const resolvedInvalid = ariaInvalid ?? (field?.invalid ? true : undefined);
    const safeValue = Number.isFinite(currentValue)
      ? Math.min(safeMax, Math.max(safeMin, currentValue))
      : safeMin;
    const span = Math.max(safeMax - safeMin, 1e-6);
    const hasZeroCenter =
      bipolarCenter !== undefined && bipolarCenter > safeMin && bipolarCenter < safeMax;
    const centerPct = hasZeroCenter ? ((bipolarCenter - safeMin) / span) * 100 : 0;
    const valuePct = Math.max(0, Math.min(100, ((safeValue - safeMin) / span) * 100));

    const tickPcts: number[] = [];
    if (showStepTicks && step > 0) {
      const count = Math.floor(span / step);
      if (count >= 2 && count <= 12) {
        for (let i = 1; i <= count; i += 1) {
          const pct = ((i * step) / span) * 100;
          if (pct < 100 - 1e-4) tickPcts.push(pct);
        }
      }
    }

    // Bypass magnetic detent during keyboard navigation so users never get trapped at bipolarCenter
    const isKeyboardRef = useRef(false);

    const snapIfPointer = (raw: number) =>
      hasZeroCenter && !isKeyboardRef.current
        ? applyBipolarDetent(raw, safeMin, safeMax, bipolarCenter, detentFraction)
        : raw;

    const slider = (
      <SliderPrimitive.Root
        ref={setSliderRef}
        id={resolvedId}
        value={[safeValue]}
        onPointerDown={() => {
          isKeyboardRef.current = false;
        }}
        onKeyDown={(e) => {
          if (SLIDER_NAV_KEYS.has(e.key)) {
            isKeyboardRef.current = true;
          }
        }}
        onValueChange={(vals) => {
          if (vals[0] !== undefined) setCurrentValue(snapIfPointer(vals[0]));
        }}
        onValueCommit={(vals) => {
          if (vals[0] !== undefined) onValueCommit?.(snapIfPointer(vals[0]));
          isKeyboardRef.current = false;
        }}
        onDoubleClick={resolvedDisabled ? undefined : onDoubleClickReset}
        min={safeMin}
        max={safeMax}
        step={step}
        disabled={resolvedDisabled}
        className={cn(
          'relative flex w-full touch-none select-none items-center cursor-pointer',
          compact ? 'min-h-[max(24px,var(--orange-target-min))] [@media(pointer:fine)]:min-h-[20px]' : 'min-h-[max(28px,var(--orange-target-min))]',
          resolvedDisabled && 'opacity-45 cursor-not-allowed',
          className,
        )}
      >
        <SliderPrimitive.Track
          className={cn(
            'relative w-full grow overflow-hidden rounded-full',
            trackGradient
              ? 'h-1.5 border border-[var(--orange-hairline)]'
              : compact
                ? 'h-[3.5px] bg-[var(--orange-slider-track)]'
                : 'h-[8px] bg-[var(--orange-slider-track)]',
          )}
          style={trackGradient ? { background: trackGradient } : undefined}
        >
          {!trackGradient &&
            (hasZeroCenter ? (
              <div
                className="absolute top-0 bottom-0 rounded-full bg-[var(--orange-slider-active)]"
                style={{
                  left: `${Math.min(centerPct, valuePct)}%`,
                  width: `${Math.abs(valuePct - centerPct)}%`,
                }}
              />
            ) : (
              <SliderPrimitive.Range className="absolute h-full rounded-full bg-[var(--orange-slider-active)]" />
            ))}
          {tickPcts.map((pct) => (
            <span
              key={pct}
              aria-hidden="true"
              style={{ left: `${pct}%` }}
              className="pointer-events-none absolute top-1/2 h-1 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--orange-detent-tick)]/60"
            />
          ))}
        </SliderPrimitive.Track>
        {hasZeroCenter && (
          <span
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute top-1/2 w-0.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--orange-detent-tick)]',
              compact ? 'h-3' : 'h-3.5',
            )}
            style={{ left: `${centerPct}%` }}
          />
        )}
        <SliderPrimitive.Thumb
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          aria-describedby={resolvedDescribedBy}
          aria-invalid={resolvedInvalid}
          className={cn(
            'block rounded-full transition-transform hover:scale-105 active:scale-[1.14]',
            compact
              ? 'h-5 w-5 [@media(pointer:fine)]:h-3.5 [@media(pointer:fine)]:w-3.5 border-2 border-[var(--orange-primary)] bg-[var(--orange-card-surface)] shadow-sm'
              : 'h-[22px] w-[22px] border-2 border-[var(--orange-primary)] bg-[var(--orange-slider-thumb)] shadow-[0_2px_8px_rgba(0,0,0,0.22)]',
          )}
        />
      </SliderPrimitive.Root>
    );

    if (name === undefined) return slider;
    return (
      <>
        <input type="hidden" name={name} value={safeValue} disabled={resolvedDisabled} />
        {slider}
      </>
    );
  },
);
OrangeSlider.displayName = 'OrangeSlider';

export interface OrangeCheckboxProps {
  checked?: boolean | 'indeterminate';
  defaultChecked?: boolean | 'indeterminate';
  onCheckedChange?: (checked: boolean) => void;
  label?: string;
  disabled?: boolean;
  id?: string;
  name?: string;
  value?: string;
  required?: boolean;
  'aria-label'?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: React.AriaAttributes['aria-invalid'];
  className?: string;
}

export const OrangeCheckbox = /*#__PURE__*/ React.forwardRef<HTMLButtonElement, OrangeCheckboxProps>(
  (
    {
      checked,
      defaultChecked = false,
      onCheckedChange,
      label,
      disabled,
      id,
      name,
      value,
      required,
      'aria-label': ariaLabel,
      'aria-describedby': ariaDescribedBy,
      'aria-invalid': ariaInvalid,
      className,
    },
    ref,
  ) => {
    const field = useOrangeField();
    const initialCheckedRef = useRef<boolean | 'indeterminate'>(defaultChecked);
    const [currentChecked, setCurrentChecked] = useControllableState<boolean | 'indeterminate'>({
      value: checked,
      defaultValue: defaultChecked,
      onChange: (next) => onCheckedChange?.(next === true),
    });
    const localRef = useRef<HTMLButtonElement | null>(null);
    const setCheckboxRef = (el: HTMLButtonElement | null) => {
      localRef.current = el;
      if (typeof ref === 'function') ref(el);
      else if (ref) ref.current = el;
    };
    useFormReset(localRef, () => {
      if (checked === undefined) setCurrentChecked(initialCheckedRef.current);
    });
    const autoId = React.useId();
    const controlId = id ?? field?.id ?? autoId;
    const resolvedDisabled = disabled ?? field?.disabled;
    const resolvedRequired = required ?? field?.required;
    const resolvedDescribedBy =
      [field?.describedBy, ariaDescribedBy].filter(Boolean).join(' ') || undefined;
    const resolvedInvalid = ariaInvalid ?? (field?.invalid ? true : undefined);
    const isActive = currentChecked === true || currentChecked === 'indeterminate';
    return (
      <div className={cn('inline-flex items-center gap-2.5', resolvedDisabled && 'opacity-45', className)}>
        <CheckboxPrimitive.Root
          ref={setCheckboxRef}
          id={controlId}
          name={name}
          value={value}
          required={resolvedRequired}
          checked={currentChecked}
          onCheckedChange={(v) => setCurrentChecked(v)}
          disabled={resolvedDisabled}
          aria-label={ariaLabel}
          aria-describedby={resolvedDescribedBy}
          aria-invalid={resolvedInvalid}
          className={cn(
            'orange-hit-expand flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-[7px] border-[1.5px] transition-colors',
            'disabled:cursor-not-allowed',
            isActive
              ? 'border-[var(--orange-primary)] bg-[var(--orange-primary)] text-[var(--orange-on-primary)]'
              : 'border-[var(--orange-checkbox-frame)] bg-transparent',
          )}
        >
          <CheckboxPrimitive.Indicator>
            {currentChecked === 'indeterminate' ? (
              <Minus className="h-3.5 w-3.5 stroke-[2.6]" aria-hidden="true" />
            ) : (
              <Check className="h-3.5 w-3.5 stroke-[2.6]" aria-hidden="true" />
            )}
          </CheckboxPrimitive.Indicator>
        </CheckboxPrimitive.Root>
        {label && (
          <label
            htmlFor={controlId}
            className={cn(
              'select-none text-[15px] text-[var(--orange-text-primary)]',
              resolvedDisabled ? 'cursor-not-allowed' : 'cursor-pointer',
            )}
          >
            {label}
          </label>
        )}
      </div>
    );
  },
);
OrangeCheckbox.displayName = 'OrangeCheckbox';

export interface OrangeSegmentedTabOption {
  value: string;
  label: string;
  icon?: React.ReactNode;
  modifiedDot?: boolean;
  disabled?: boolean;
}

export interface OrangeSegmentedTabsProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  options: OrangeSegmentedTabOption[];
  size?: 'xs' | 'sm' | 'md';
  accentSelected?: boolean;
  fullWidth?: boolean;
  name?: string;
  disabled?: boolean;
}

const SEG_LIST_SIZE: Record<'xs' | 'sm' | 'md', string> = {
  xs: 'h-[var(--orange-control-h-xs)] p-[2px]',
  sm: 'h-[var(--orange-control-h-sm)] p-[2.5px]',
  md: 'h-[var(--orange-control-h-md)] p-[3px]',
};

const SEG_TRIGGER_SIZE: Record<'xs' | 'sm' | 'md', string> = {
  xs: 'px-2.5 text-[11px]',
  sm: 'px-3 text-[12px]',
  md: 'px-3 text-[13px]',
};

/**
 * 分段胶囊页签（弹簧滑动指示胶囊 + 统一密度高度栅格 + 完整方向键漫游）。
 */
export const OrangeSegmentedTabs = /*#__PURE__*/ React.forwardRef<HTMLDivElement, OrangeSegmentedTabsProps>(
  (
    {
      value,
      defaultValue,
      onValueChange,
      options,
      size = 'md',
      accentSelected = false,
      fullWidth = true,
      name,
      disabled,
      id,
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
    const firstEnabledOption = options.find((opt) => !opt.disabled);
    const fallbackDefault = defaultValue ?? firstEnabledOption?.value ?? options[0]?.value ?? '';
    const initialDefaultRef = useRef<string>(fallbackDefault);
    const [currentValue, setCurrentValue] = useControllableState({
      value,
      defaultValue: fallbackDefault,
      onChange: onValueChange,
    });
    const resolvedDisabled = disabled ?? field?.disabled ?? false;
    const resolvedId = id ?? field?.id;
    const resolvedDescribedBy =
      [field?.describedBy, ariaDescribedBy].filter(Boolean).join(' ') || undefined;
    const resolvedInvalid = ariaInvalid ?? (field?.invalid ? true : undefined);
    const listRef = useRef<HTMLDivElement | null>(null);
    useFormReset(listRef, () => {
      if (value === undefined) setCurrentValue(initialDefaultRef.current);
    });
    const btnRefs = useRef<Array<HTMLButtonElement | null>>([]);
    const [indicator, setIndicator] = useState<{ left: number; width: number } | null>(null);

    const activeIdx = options.findIndex((opt) => opt.value === currentValue);
    const hasSelected = activeIdx >= 0 && !options[activeIdx]?.disabled;
    const firstEnabledIndex = options.findIndex((opt) => !opt.disabled);
    const optionsFingerprint = options
      .map((opt) => `${opt.value}\0${opt.label}\0${opt.disabled ? 1 : 0}\0${opt.modifiedDot ? 1 : 0}`)
      .join('\n');

    const setMergedRef = (el: HTMLDivElement | null) => {
      listRef.current = el;
      if (typeof ref === 'function') ref(el);
      else if (ref) ref.current = el;
    };

    useLayoutEffect(() => {
      const update = () => {
        const container = listRef.current;
        const activeBtn = activeIdx >= 0 ? btnRefs.current[activeIdx] : null;
        if (!container || !activeBtn) {
          setIndicator((prev) => (prev === null ? prev : null));
          return;
        }
        const left = activeBtn.offsetLeft;
        const width = activeBtn.offsetWidth;
        setIndicator((prev) => (prev && prev.left === left && prev.width === width ? prev : { left, width }));
      };
      update();
      if (typeof ResizeObserver === 'undefined' || !listRef.current) return;
      let rafId: number | null = null;
      const scheduleUpdate = () => {
        if (typeof requestAnimationFrame !== 'function') {
          update();
          return;
        }
        if (rafId !== null) return;
        rafId = requestAnimationFrame(() => {
          rafId = null;
          update();
        });
      };
      const ro = new ResizeObserver(scheduleUpdate);
      ro.observe(listRef.current);
      const activeBtn = activeIdx >= 0 ? btnRefs.current[activeIdx] : null;
      if (activeBtn) ro.observe(activeBtn);
      return () => {
        ro.disconnect();
        if (rafId !== null && typeof cancelAnimationFrame === 'function') {
          cancelAnimationFrame(rafId);
        }
      };
    }, [activeIdx, optionsFingerprint, size, fullWidth]);

    const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
      if (resolvedDisabled) return;
      const enabledIndices = options
        .map((opt, idx) => (opt.disabled ? -1 : idx))
        .filter((idx) => idx >= 0);
      if (enabledIndices.length === 0) return;

      const pos = enabledIndices.indexOf(currentIndex);
      let nextIndex = -1;
      if (e.key === 'ArrowRight') {
        nextIndex = enabledIndices[(pos + 1) % enabledIndices.length];
      } else if (e.key === 'ArrowLeft') {
        nextIndex = enabledIndices[(pos - 1 + enabledIndices.length) % enabledIndices.length];
      } else if (e.key === 'Home') {
        nextIndex = enabledIndices[0];
      } else if (e.key === 'End') {
        nextIndex = enabledIndices[enabledIndices.length - 1];
      }
      if (nextIndex >= 0) {
        e.preventDefault();
        setCurrentValue(options[nextIndex].value);
        btnRefs.current[nextIndex]?.focus();
      }
    };

    const tablist = (
      <div
        ref={setMergedRef}
        id={resolvedId}
        role="tablist"
        aria-label={ariaLabel ?? locale.forms.segmentedLabel}
        aria-describedby={resolvedDescribedBy}
        aria-invalid={resolvedInvalid}
        aria-disabled={resolvedDisabled || undefined}
        className={cn(
          'relative inline-flex items-center rounded-full bg-[var(--orange-segmented-track,var(--orange-input-surface))]',
          fullWidth ? 'w-full' : 'w-auto',
          resolvedDisabled && 'opacity-45',
          SEG_LIST_SIZE[size],
          className,
        )}
        {...props}
      >
        {indicator && indicator.width > 0 && (
          <span
            aria-hidden="true"
            style={{
              width: `${indicator.width}px`,
              transform: `translateX(${indicator.left}px)`,
            }}
            className={cn(
              'pointer-events-none absolute left-0 rounded-full transition-[transform,width] duration-200 ease-[var(--orange-ease-default)]',
              size === 'xs' ? 'inset-y-[2px]' : size === 'sm' ? 'inset-y-[2.5px]' : 'inset-y-[3px]',
              accentSelected
                ? 'bg-[var(--orange-primary)]/16 ring-1 ring-[var(--orange-primary)]/45'
                : 'bg-[var(--orange-segmented-pill,var(--orange-card-surface))] ring-1 ring-[var(--orange-segmented-pill-border,transparent)] shadow-sm',
            )}
          />
        )}
        {options.map((opt, idx) => {
          const active = opt.value === currentValue;
          const isDisabled = resolvedDisabled || opt.disabled;
          const isTabbable = hasSelected ? active : idx === firstEnabledIndex;
          return (
            <button
              key={opt.value}
              ref={(el) => {
                btnRefs.current[idx] = el;
              }}
              type="button"
              role="tab"
              aria-selected={active}
              tabIndex={isDisabled ? -1 : isTabbable ? 0 : -1}
              disabled={isDisabled}
              data-state={active ? 'active' : 'inactive'}
              onClick={() => {
                if (!isDisabled) setCurrentValue(opt.value);
              }}
              onKeyDown={(e) => handleKeyDown(e, idx)}
              className={cn(
                'orange-press-button relative z-10 inline-flex h-full min-w-0 items-center justify-center gap-1 rounded-full font-medium whitespace-nowrap select-none',
                fullWidth ? 'flex-1' : 'flex-none',
                'disabled:pointer-events-none disabled:opacity-40',
                size === 'xs' && options.length >= 5 ? 'px-1.5 text-[11px]' : SEG_TRIGGER_SIZE[size],
                active
                  ? accentSelected
                    ? 'font-semibold text-[var(--orange-primary)]'
                    : 'font-semibold text-[var(--orange-text-primary)]'
                  : 'text-[var(--orange-text-secondary)] hover:text-[var(--orange-text-primary)]',
                // SSR / before measurement fallback
                !(indicator && indicator.width > 0) &&
                  active &&
                  (accentSelected
                    ? 'bg-[var(--orange-primary)]/16 ring-1 ring-[var(--orange-primary)]/45'
                    : 'bg-[var(--orange-segmented-pill,var(--orange-card-surface))] ring-1 ring-[var(--orange-segmented-pill-border,transparent)] shadow-sm'),
              )}
            >
              {opt.icon}
              <span className="truncate">{opt.label}</span>
              {opt.modifiedDot && (
                <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--orange-primary)]" />
              )}
            </button>
          );
        })}
      </div>
    );

    if (name === undefined) return tablist;
    return (
      <>
        <input type="hidden" name={name} value={currentValue} disabled={resolvedDisabled} />
        {tablist}
      </>
    );
  },
);
OrangeSegmentedTabs.displayName = 'OrangeSegmentedTabs';
